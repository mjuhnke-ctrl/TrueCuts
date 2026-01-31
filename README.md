# TrueCuts Build Your Box

Custom meat box ordering system with Stripe Checkout integration.

Customers choose 3 beef + 5 pork cuts at a flat $125 price, pay via Stripe, and you receive the order with full selection details.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   Then edit `.env` with your Stripe keys.

3. **Run the server:**
   ```bash
   npm start
   ```

4. **Visit:** `http://localhost:3000/custom-box`

## Stripe Setup

1. Create a Stripe account at [stripe.com](https://stripe.com)
2. Get your **Secret Key** from [Dashboard > API Keys](https://dashboard.stripe.com/apikeys)
3. For webhooks, create an endpoint in [Dashboard > Webhooks](https://dashboard.stripe.com/webhooks) pointing to `https://yourdomain.com/api/webhook`
   - Subscribe to: `checkout.session.completed`
   - Copy the signing secret to `STRIPE_WEBHOOK_SECRET`

### Local Testing with Stripe CLI

```bash
stripe listen --forward-to localhost:3000/api/webhook
```
Use the webhook signing secret it prints for your `.env`.

## Pages

| URL | Description |
|-----|-------------|
| `/custom-box` | Landing page with selection form |
| `/success` | Post-payment confirmation |
| `/cancel` | Payment canceled redirect |

## API Endpoints

| Method | URL | Description |
|--------|-----|-------------|
| `POST` | `/api/create-checkout-session` | Validates selections, creates Stripe session |
| `POST` | `/api/webhook` | Stripe webhook for order logging |
| `GET` | `/api/orders` | View orders (requires `x-admin-key` header) |

## Order Notifications (Zapier / Make.com)

Set `NOTIFICATION_WEBHOOK_URL` in `.env` to receive POST requests on each completed order. The payload includes:

```json
{
  "timestamp": "2025-01-15T10:30:00.000Z",
  "paymentId": "pi_...",
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "customerPhone": "+15551234567",
  "beefSelections": "Ribeye Steak | Sirloin Steak | Ground Beef (80/20, 1 lb)",
  "porkSelections": "Sugar Cured Smoked Bacon | Pork Chops (2 pack) | ...",
  "deliveryPreference": "pickup",
  "amountPaid": "$125.00",
  "status": "paid"
}
```

Use this with Zapier to:
- Send yourself an email/SMS notification
- Add a row to Google Sheets
- Generate a packing slip

## Business Rules

- **Beef:** Exactly 3, max 1 premium (Ribeye or T-Bone)
- **Pork:** Exactly 5, max 1 premium (Shoulder Roast or Pork Ribeye Chops)
- **No duplicates** within a category
- All rules enforced both client-side and server-side

## Deployment on Hostinger

1. Upload files via File Manager or Git
2. Set up Node.js application in Hostinger panel
3. Set environment variables in the Hostinger Node.js config
4. Point your domain to the Node.js app
5. Configure Stripe webhook URL with your production domain
