import { z } from 'zod';

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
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
