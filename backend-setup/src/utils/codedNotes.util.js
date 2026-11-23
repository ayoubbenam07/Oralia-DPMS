/**
 * Coded Notes Parser (C5)
 * 
 * Converts clinic shorthand codes entered by the receptionist
 * into integer amountPaidDA values while preserving the original code.
 * 
 * Pattern: "V" + multiplier → multiplier × 1,000 DA
 *   V1 → 1,000 DA
 *   V2 → 2,000 DA
 *   V5 → 5,000 DA
 *   V10 → 10,000 DA
 *   V15 → 15,000 DA
 *   etc.
 */

const CODED_NOTE_REGEX = /^V(\d+)$/i;

/**
 * Parses a coded note string into an amount in DA.
 * @param {string} code - The shorthand code (e.g., "V1", "V5")
 * @returns {{ amount: number, code: string } | null} - Parsed amount or null if not a valid code
 */
export function parseCodedNote(code) {
  if (!code || typeof code !== 'string') return null;

  const match = code.trim().match(CODED_NOTE_REGEX);
  if (!match) return null;

  const multiplier = parseInt(match[1], 10);
  if (multiplier <= 0 || isNaN(multiplier)) return null;

  return {
    amount: multiplier * 1000,
    code: code.trim().toUpperCase(),
  };
}

/**
 * Resolves a payment amount from either a direct amountPaidDA or a coded note.
 * @param {{ amountPaidDA?: number, codedNote?: string }} input
 * @returns {{ amountPaidDA: number, codedNote: string | null }}
 */
export function resolvePaymentAmount({ amountPaidDA, codedNote }) {
  // If a coded note is provided, parse it
  if (codedNote) {
    const parsed = parseCodedNote(codedNote);
    if (parsed) {
      return { amountPaidDA: parsed.amount, codedNote: parsed.code };
    }
    // If code is invalid but amountPaidDA was also provided, use that
    if (amountPaidDA && amountPaidDA > 0) {
      return { amountPaidDA, codedNote };
    }
    throw new Error(`Invalid coded note: "${codedNote}". Expected format: V1, V2, V5, etc.`);
  }

  // No coded note, use direct amount
  if (!amountPaidDA || amountPaidDA <= 0) {
    throw new Error('Either a valid amountPaidDA or codedNote is required.');
  }

  return { amountPaidDA, codedNote: null };
}

