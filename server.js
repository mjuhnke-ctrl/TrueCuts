require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const { validateSelections, RULES } = require('./utils/validation');
const rateLimit = require('./utils/rateLimit');

const app = express();
const PORT = process.env.PORT || 3000;

// Stripe webhook needs raw body, so we set it up before express.json()
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Webhook route must come before express.json() middleware
app.post('/api/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const metadata = session.metadata || {};
    const customerEmail = session.customer_details?.email || 'N/A';
    const customerName = session.customer_details?.name || 'N/A';
    const customerPhone = session.customer_details?.phone || 'N/A';

    const orderRecord = {
      timestamp: new Date().toISOString(),
      paymentId: session.payment_intent,
      sessionId: session.id,
      customerName,
      customerEmail,
      customerPhone,
      beefSelections: metadata.beef || '',
      porkSelections: metadata.pork || '',
      deliveryPreference: metadata.delivery_preference || '',
      amountPaid: `$${(session.amount_total / 100).toFixed(2)}`,
      status: 'paid',
    };

    // Log to orders.json (append)
    const ordersFile = path.join(__dirname, 'orders.json');
    let orders = [];
    try {
      if (fs.existsSync(ordersFile)) {
        orders = JSON.parse(fs.readFileSync(ordersFile, 'utf8'));
      }
    } catch (e) {
      orders = [];
    }
    orders.push(orderRecord);
    fs.writeFileSync(ordersFile, JSON.stringify(orders, null, 2));

    console.log('--- NEW ORDER ---');
    console.log(JSON.stringify(orderRecord, null, 2));
    console.log('-----------------');

    // If NOTIFICATION_WEBHOOK_URL is set (e.g. Zapier), POST the order data
    if (process.env.NOTIFICATION_WEBHOOK_URL) {
      try {
        const response = await fetch(process.env.NOTIFICATION_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(orderRecord),
        });
        console.log('Notification webhook response:', response.status);
      } catch (err) {
        console.error('Failed to send notification webhook:', err.message);
      }
    }
  }

  res.json({ received: true });
});

// JSON body parsing for all other routes
app.use(express.json());

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Route: /custom-box serves the landing page
app.get('/custom-box', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Route: /success
app.get('/success', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'success.html'));
});

// Route: /cancel
app.get('/cancel', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'cancel.html'));
});

// API: Create Stripe Checkout Session
app.post('/api/create-checkout-session', rateLimit, async (req, res) => {
  try {
    const { beefSelections, porkSelections, deliveryPreference } = req.body;

    // Server-side validation (never trust client)
    const validation = validateSelections(beefSelections, porkSelections);
    if (!validation.valid) {
      return res.status(400).json({ errors: validation.errors });
    }

    // Build human-readable metadata for Stripe
    const beefMeta = validation.beefNames.join(' | ');
    const porkMeta = validation.porkNames.join(' | ');

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'TrueCuts Build Your Box',
              description: `Beef: ${beefMeta} — Pork: ${porkMeta}`,
            },
            unit_amount: RULES.price,
          },
          quantity: 1,
        },
      ],
      metadata: {
        beef: beefMeta,
        pork: porkMeta,
        delivery_preference: deliveryPreference || 'not specified',
      },
      payment_intent_data: {
        metadata: {
          beef: beefMeta,
          pork: porkMeta,
          delivery_preference: deliveryPreference || 'not specified',
        },
      },
      customer_creation: 'always',
      phone_number_collection: { enabled: true },
      success_url: `${process.env.DOMAIN || `http://localhost:${PORT}`}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.DOMAIN || `http://localhost:${PORT}`}/cancel`,
    });

    res.json({ url: session.url });
  } catch (err) {
    console.error('Checkout session error:', err.message);
    res.status(500).json({ error: 'Failed to create checkout session. Please try again.' });
  }
});

// API: View orders (basic admin — protect in production)
app.get('/api/orders', (req, res) => {
  const adminKey = req.headers['x-admin-key'];
  if (adminKey !== process.env.ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const ordersFile = path.join(__dirname, 'orders.json');
  try {
    if (fs.existsSync(ordersFile)) {
      const orders = JSON.parse(fs.readFileSync(ordersFile, 'utf8'));
      return res.json(orders);
    }
    return res.json([]);
  } catch (e) {
    return res.status(500).json({ error: 'Failed to read orders.' });
  }
});

// Redirect root to /custom-box
app.get('/', (req, res) => {
  res.redirect('/custom-box');
});

app.listen(PORT, () => {
  console.log(`TrueCuts Build Your Box running on port ${PORT}`);
  console.log(`Visit: http://localhost:${PORT}/custom-box`);
});
