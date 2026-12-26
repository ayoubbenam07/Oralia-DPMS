import { z } from 'zod';

const isValidCalendarDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const dateSchema = z.string().refine(isValidCalendarDate, { message: 'Invalid calendar date (expected YYYY-MM-DD)' });
export const cashCountSchema = z.object({ sessionDate: dateSchema, countedAmountDA: z.number().int().nonnegative() });
export const closeCashSchema = z.object({ sessionDate: dateSchema });
export const expenseSchema = z.object({
  amountDA: z.number().int().positive(),
  category: z.enum(['LABORATOIRE', 'SALAIRES', 'FOURNITURES', 'AUTRES_POSTES']),
  description: z.string().trim().min(1).max(240),
  occurrenceDate: dateSchema,
  payee: z.string().trim().max(160).optional().nullable(),
});
export const expensesQuerySchema = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional() });
