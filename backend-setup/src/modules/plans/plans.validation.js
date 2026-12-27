import { z } from 'zod';

const uuid = z.string().uuid();
const isValidCalendarDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const date = z.string().refine(isValidCalendarDate, { message: 'Invalid calendar date (expected YYYY-MM-DD)' });
export const estimatesQuery = z.object({ from: date.optional(), to: date.optional() }).refine((v) => !v.from || !v.to || v.from <= v.to, { message: 'from must be before or equal to to' });
export const createEstimateSchema = z.object({
  patientId: uuid,
  workCategory: z.enum(['SOINS_CONSERVATEURS', 'ORTHOPEDIE_DENTO_FACIALE', 'IMPLANTS', 'CHIRURGIE', 'PARODONTOLOGIE', 'PROTHESE_FIXE', 'PROTHESE_AMOVIBLE', 'BLANCHIMENT', 'TRAITEMENT_MEDICAMENTEUX']),
  description: z.string().trim().min(1).max(240),
  totalPriceDA: z.number().int().positive(),
});
export const estimateVersionSchema = createEstimateSchema.omit({ patientId: true });
export const estimateTransitionSchema = z.object({ status: z.enum(['PRESENTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED', 'STARTED', 'COMPLETED']) });
export const careSheetSchema = z.object({ patientId: uuid, actId: uuid, sessionDate: date, organism: z.string().trim().min(1).max(160) });
