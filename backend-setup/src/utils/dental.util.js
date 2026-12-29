/**
 * Dental domain & normalization helpers.
 */

const VALID_PERMANENT_FDI = new Set([
  11, 12, 13, 14, 15, 16, 17, 18,
  21, 22, 23, 24, 25, 26, 27, 28,
  31, 32, 33, 34, 35, 36, 37, 38,
  41, 42, 43, 44, 45, 46, 47, 48,
]);

const VALID_DECIDUOUS_FDI = new Set([
  51, 52, 53, 54, 55,
  61, 62, 63, 64, 65,
  71, 72, 73, 74, 75,
  81, 82, 83, 84, 85,
]);

export function isValidFdiTooth(code) {
  if (!Number.isInteger(code)) return false;
  return VALID_PERMANENT_FDI.has(code) || VALID_DECIDUOUS_FDI.has(code);
}

/**
 * Normalizes an Algerian / international phone string for duplicate checks.
 * Strips whitespace, hyphens, dots, parentheses; maps leading 00213/+213 to 0.
 */
export function normalizePhone(phone) {
  if (!phone || typeof phone !== 'string') return '';
  let cleaned = phone.replace(/[^0-9+]/g, '');
  if (cleaned.startsWith('+213')) {
    cleaned = `0${cleaned.slice(4)}`;
  } else if (cleaned.startsWith('00213')) {
    cleaned = `0${cleaned.slice(5)}`;
  }
  return cleaned;
}

/**
 * Safe error factory ensuring HTTP errors have a clean message and statusCode.
 */
export function httpError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}
