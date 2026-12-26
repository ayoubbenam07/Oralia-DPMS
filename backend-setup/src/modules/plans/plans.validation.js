import { z } from 'zod';

const uuid = z.string().uuid();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const estimatesQuery = z.object({ from: date.optional(), to: date.optional() });
export const createEstimateSchema = z.object({
  patientId: uuid,
  workCategory: z.enum(['SOINS_CONSERVATEURS', 'ORTHOPEDIE_DENTO_FACIALE', 'IMPLANTS', 'CHIRURGIE', 'PARODONTOLOGIE', 'PROTHESE_FIXE', 'PROTHESE_AMOVIBLE', 'BLANCHIMENT', 'TRAITEMENT_MEDICAMENTEUX']),
  description: z.string().trim().min(1).max(240),
  totalPriceDA: z.number().int().positive(),
});
export const estimateVersionSchema = createEstimateSchema.omit({ patientId: true });
export const estimateTransitionSchema = z.object({ status: z.enum(['PRESENTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED', 'STARTED', 'COMPLETED']) });
export const careSheetSchema = z.object({ patientId: uuid, actId: uuid, sessionDate: date, organism: z.string().trim().min(1).max(160) });
