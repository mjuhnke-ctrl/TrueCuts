// Product catalog and validation rules for Build Your Box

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
  price: 12500, // $125.00 in cents
};

function getItemById(id, catalog) {
  return catalog.find(item => item.id === id) || null;
}

/**
 * Validate the full selection payload.
 * Returns { valid: boolean, errors: string[], beefNames: string[], porkNames: string[] }
 */
function validateSelections(beefSelections, porkSelections) {
  const errors = [];

  // --- Beef validation ---
  if (!Array.isArray(beefSelections)) {
    errors.push('Beef selections must be an array.');
    return { valid: false, errors, beefNames: [], porkNames: [] };
  }

  if (beefSelections.length !== RULES.beef.required) {
    errors.push(`You must select exactly ${RULES.beef.required} beef items. You selected ${beefSelections.length}.`);
  }

  const beefItems = beefSelections.map(id => getItemById(id, BEEF_ITEMS));
  const invalidBeef = beefSelections.filter((id, i) => !beefItems[i]);
  if (invalidBeef.length > 0) {
    errors.push(`Invalid beef selection(s): ${invalidBeef.join(', ')}`);
  }

  const beefDuplicates = beefSelections.filter((id, i) => beefSelections.indexOf(id) !== i);
  if (beefDuplicates.length > 0) {
    errors.push('Duplicate beef selections are not allowed.');
  }

  const beefPremiumCount = beefItems.filter(item => item && item.premium).length;
  if (beefPremiumCount > RULES.beef.maxPremium) {
    errors.push(`Maximum ${RULES.beef.maxPremium} premium beef cut allowed. You selected ${beefPremiumCount}.`);
  }

  // --- Pork validation ---
  if (!Array.isArray(porkSelections)) {
    errors.push('Pork selections must be an array.');
    return { valid: false, errors, beefNames: [], porkNames: [] };
  }

  if (porkSelections.length !== RULES.pork.required) {
    errors.push(`You must select exactly ${RULES.pork.required} pork items. You selected ${porkSelections.length}.`);
  }

  const porkItems = porkSelections.map(id => getItemById(id, PORK_ITEMS));
  const invalidPork = porkSelections.filter((id, i) => !porkItems[i]);
  if (invalidPork.length > 0) {
    errors.push(`Invalid pork selection(s): ${invalidPork.join(', ')}`);
  }

  const porkDuplicates = porkSelections.filter((id, i) => porkSelections.indexOf(id) !== i);
  if (porkDuplicates.length > 0) {
    errors.push('Duplicate pork selections are not allowed.');
  }

  const porkPremiumCount = porkItems.filter(item => item && item.premium).length;
  if (porkPremiumCount > RULES.pork.maxPremium) {
    errors.push(`Maximum ${RULES.pork.maxPremium} premium pork cut allowed. You selected ${porkPremiumCount}.`);
  }

  const beefNames = beefItems.filter(Boolean).map(item => item.name);
  const porkNames = porkItems.filter(Boolean).map(item => item.name);

  return {
    valid: errors.length === 0,
    errors,
    beefNames,
    porkNames,
  };
}

module.exports = {
  BEEF_ITEMS,
  PORK_ITEMS,
  RULES,
  validateSelections,
};
