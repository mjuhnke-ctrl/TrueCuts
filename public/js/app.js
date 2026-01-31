// =========================================
// TrueCuts Build Your Box - Client Logic
// =========================================

const BEEF_ITEMS = [
  { id: 'ribeye', name: 'Ribeye Steak', premium: true },
  { id: 'tbone', name: 'T-Bone Steak', premium: true },
  { id: 'sirloin', name: 'Sirloin Steak', premium: false },
  { id: 'chuck', name: 'Chuck Steak', premium: false },
  { id: 'ground_beef', name: 'Ground Beef (80/20, 1 lb)', premium: false },
];

const PORK_ITEMS = [
  { id: 'smoked_bacon', name: 'Sugar Cured Smoked Bacon', premium: false },
  { id: 'bacon_ends', name: 'Sugar Cured Bacon Ends (1 lb)', premium: false },
  { id: 'pork_chops', name: 'Pork Chops (2 pack)', premium: false },
  { id: 'bratwurst', name: 'TrueCuts Original Bratwurst (1 lb)', premium: false },
  { id: 'ground_pork', name: 'TrueCuts Ground Pork (1 lb)', premium: false },
  { id: 'shoulder_roast', name: 'Pork Bone-In Shoulder Roast (~4-5 lb)', premium: true },
  { id: 'pork_ribeye', name: 'Pork Ribeye Chops (2 pack)', premium: true },
];

const RULES = {
  beef: { required: 3, maxPremium: 1 },
  pork: { required: 5, maxPremium: 1 },
};

// State
const state = {
  beef: [],
  pork: [],
};

// DOM refs
const beefGrid = document.getElementById('beef-grid');
const porkGrid = document.getElementById('pork-grid');
const beefCountEl = document.getElementById('beef-count');
const porkCountEl = document.getElementById('pork-count');
const beefCounterEl = document.getElementById('beef-counter');
const porkCounterEl = document.getElementById('pork-counter');
const beefErrorEl = document.getElementById('beef-error');
const porkErrorEl = document.getElementById('pork-error');
const formErrorEl = document.getElementById('form-error');
const summaryTextEl = document.getElementById('summary-text');
const payButton = document.getElementById('pay-button');
const form = document.getElementById('box-form');

// ---- Render item cards ---- //

function renderItems(container, items, category) {
  container.innerHTML = '';
  items.forEach(item => {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.dataset.id = item.id;
    card.dataset.category = category;
    card.dataset.premium = item.premium ? 'true' : 'false';

    card.innerHTML = `
      <div class="item-checkbox">
        <span class="item-checkbox-check">&#10003;</span>
      </div>
      <div class="item-info">
        <div class="item-name">${item.name}</div>
        ${item.premium ? '<div class="item-badge">Premium Cut</div>' : ''}
      </div>
    `;

    card.addEventListener('click', () => toggleItem(card, item, category));
    container.appendChild(card);
  });
}

// ---- Toggle selection ---- //

function toggleItem(card, item, category) {
  const selections = state[category];
  const rules = RULES[category];
  const items = category === 'beef' ? BEEF_ITEMS : PORK_ITEMS;
  const isSelected = selections.includes(item.id);

  if (isSelected) {
    // Deselect
    state[category] = selections.filter(id => id !== item.id);
  } else {
    // Check if at max count
    if (selections.length >= rules.required) {
      return; // Can't add more
    }

    // Check premium limit
    if (item.premium) {
      const currentPremium = selections.filter(id => {
        const found = items.find(i => i.id === id);
        return found && found.premium;
      }).length;
      if (currentPremium >= rules.maxPremium) {
        showCategoryError(category, `Maximum ${rules.maxPremium} premium cut allowed per category.`);
        return;
      }
    }

    state[category].push(item.id);
  }

  updateUI();
}

// ---- Update all UI ---- //

function updateUI() {
  updateCategory('beef', BEEF_ITEMS, beefGrid, beefCountEl, beefCounterEl, beefErrorEl);
  updateCategory('pork', PORK_ITEMS, porkGrid, porkCountEl, porkCounterEl, porkErrorEl);
  updateSummary();
  updatePayButton();
}

function updateCategory(category, items, grid, countEl, counterEl, errorEl) {
  const selections = state[category];
  const rules = RULES[category];

  // Update counter
  countEl.textContent = selections.length;
  counterEl.classList.remove('complete', 'over');
  if (selections.length === rules.required) {
    counterEl.classList.add('complete');
  } else if (selections.length > rules.required) {
    counterEl.classList.add('over');
  }

  // Count premium selected
  const premiumSelected = selections.filter(id => {
    const found = items.find(i => i.id === id);
    return found && found.premium;
  }).length;

  // Update cards
  const cards = grid.querySelectorAll('.item-card');
  cards.forEach(card => {
    const id = card.dataset.id;
    const isPremium = card.dataset.premium === 'true';
    const isSelected = selections.includes(id);

    card.classList.toggle('selected', isSelected);

    // Disable logic:
    // - at max count and not selected
    // - premium and at premium limit and not selected
    const atMax = selections.length >= rules.required && !isSelected;
    const premiumBlocked = isPremium && premiumSelected >= rules.maxPremium && !isSelected;

    card.classList.toggle('disabled', atMax || premiumBlocked);
  });

  // Clear error when valid
  if (selections.length <= rules.required) {
    errorEl.textContent = '';
  }
}

function updateSummary() {
  const beefNames = state.beef.map(id => BEEF_ITEMS.find(i => i.id === id)?.name).filter(Boolean);
  const porkNames = state.pork.map(id => PORK_ITEMS.find(i => i.id === id)?.name).filter(Boolean);

  if (beefNames.length === 0 && porkNames.length === 0) {
    summaryTextEl.textContent = 'Select your cuts above to continue.';
    return;
  }

  let text = '';
  if (beefNames.length > 0) {
    text += `Beef: ${beefNames.join(', ')}`;
  }
  if (porkNames.length > 0) {
    if (text) text += ' — ';
    text += `Pork: ${porkNames.join(', ')}`;
  }
  summaryTextEl.textContent = text;
}

function updatePayButton() {
  const beefValid = state.beef.length === RULES.beef.required;
  const porkValid = state.pork.length === RULES.pork.required;
  payButton.disabled = !(beefValid && porkValid);
}

function showCategoryError(category, message) {
  const el = category === 'beef' ? beefErrorEl : porkErrorEl;
  el.textContent = message;
  setTimeout(() => {
    if (el.textContent === message) el.textContent = '';
  }, 3000);
}

// ---- Form submission ---- //

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  // Final client-side validation
  if (state.beef.length !== RULES.beef.required) {
    showCategoryError('beef', `Please select exactly ${RULES.beef.required} beef items.`);
    return;
  }
  if (state.pork.length !== RULES.pork.required) {
    showCategoryError('pork', `Please select exactly ${RULES.pork.required} pork items.`);
    return;
  }

  const deliveryPreference = document.querySelector('input[name="delivery"]:checked')?.value || 'pickup';

  // Disable button and show loading
  payButton.disabled = true;
  payButton.classList.add('loading');
  formErrorEl.textContent = '';

  try {
    const response = await fetch('/api/create-checkout-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        beefSelections: state.beef,
        porkSelections: state.pork,
        deliveryPreference,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const errorMsg = data.errors ? data.errors.join(' ') : data.error || 'Something went wrong.';
      formErrorEl.textContent = errorMsg;
      payButton.disabled = false;
      payButton.classList.remove('loading');
      return;
    }

    // Redirect to Stripe Checkout
    window.location.href = data.url;
  } catch (err) {
    formErrorEl.textContent = 'Network error. Please check your connection and try again.';
    payButton.disabled = false;
    payButton.classList.remove('loading');
  }
});

// ---- Show canceled banner if redirected from Stripe ---- //

function checkCanceled() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('canceled') === 'true' || document.referrer.includes('/cancel')) {
    // Already handled on /cancel page, but just in case
  }
}

// ---- Init ---- //

renderItems(beefGrid, BEEF_ITEMS, 'beef');
renderItems(porkGrid, PORK_ITEMS, 'pork');
updateUI();
checkCanceled();
