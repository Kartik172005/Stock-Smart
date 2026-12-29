/**
 * Tiny dependency-free validation helpers.
 * Every failure returns { field: message } so the UI can show inline errors.
 */

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || '').trim());
}

function validateRegister({ name, email, password }) {
  const errors = {};
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (cleanName.length < 2) errors.name = 'Name must be at least 2 characters.';
  if (cleanName.length > 60) errors.name = 'Name must be 60 characters or fewer.';
  if (!isEmail(cleanEmail)) errors.email = 'Enter a valid email address.';
  if (String(password || '').length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return { errors, cleanName, cleanEmail };
}

function validateLogin({ email, password }) {
  const errors = {};
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!isEmail(cleanEmail)) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Password is required.';

  return { errors, cleanEmail };
}

/**
 * Trading payload validation. `maxQuantity` (optional) additionally caps the amount.
 */
function validateTrade({ symbol, quantity, maxQuantity }) {
  const errors = {};
  const cleanSymbol = String(symbol || '').trim().toUpperCase();

  if (!cleanSymbol) {
    errors.symbol = 'Stock symbol is required.';
  } else if (!/^[A-Z0-9&\-]{1,20}$/.test(cleanSymbol)) {
    errors.symbol = 'Invalid stock symbol.';
  }

  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty <= 0) {
    errors.quantity = 'Quantity must be a whole number greater than 0.';
  } else if (Number.isFinite(maxQuantity) && qty > maxQuantity) {
    errors.quantity = maxQuantity
      ? `You cannot sell ${qty} share(s) of ${cleanSymbol}. You only own ${maxQuantity}.`
      : `You cannot sell ${qty} share(s) of ${cleanSymbol}. You do not own any shares of this stock.`;
  }

  return { errors, cleanSymbol, qty };
}

module.exports = {
  isEmail,
  validateRegister,
  validateLogin,
  validateTrade,
};
