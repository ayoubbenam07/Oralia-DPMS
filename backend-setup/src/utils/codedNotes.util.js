import prisma from '../config/db.js';

/**
 * Coded Notes Parser (C5)
 *
 * Resolves clinic shorthand codes (`V1=1000`, `V2=2000`, `V5=5000`, `V10=10000`, `V40=40000`)
 * from the `payment_code` lookup table first, with fallback to `V<n>` pattern (`n * 1000 DA`),
 * while still permitting free integer DA amounts.
 */

const CODED_NOTE_REGEX = /^V(\d+)$/i;

export function parseCodedNote(code) {
  if (!code || typeof code !== 'string') return null;

  const match = code.trim().match(CODED_NOTE_REGEX);
  if (!match) return null;

  const multiplier = parseInt(match[1], 10);
  if (multiplier <= 0 || Number.isNaN(multiplier)) return null;

  return {
    amount: multiplier * 1000,
    code: code.trim().toUpperCase(),
  };
}

/**
 * Resolves a payment amount from `payment_code` DB lookup, shorthand regex, or direct `amountPaidDA`.
 */
export async function resolvePaymentAmount({ amountPaidDA, codedNote }, dbClient = prisma) {
  if (codedNote && codedNote.trim().length > 0) {
    const normalizedCode = codedNote.trim().toUpperCase();
    const lookup = await dbClient.paymentCode.findUnique({
      where: { code: normalizedCode },
    });

    if (lookup && lookup.isActive) {
      return { amountPaidDA: lookup.amountDa, codedNote: lookup.code };
    }

    const parsed = parseCodedNote(normalizedCode);
    if (parsed) {
      return { amountPaidDA: parsed.amount, codedNote: parsed.code };
    }

    if (amountPaidDA && amountPaidDA > 0) {
      return { amountPaidDA, codedNote: codedNote.trim() };
    }

    const err = new Error(`Invalid coded note: "${codedNote}". Expected V1, V2, V5, V10, V40, etc.`);
    err.statusCode = 400;
    throw err;
  }

  if (!amountPaidDA || amountPaidDA <= 0) {
    const err = new Error('Either a valid positive amountPaidDA or codedNote is required.');
    err.statusCode = 400;
    throw err;
  }

  return { amountPaidDA, codedNote: null };
}
