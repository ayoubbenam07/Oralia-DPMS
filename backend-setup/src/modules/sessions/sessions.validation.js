import { z } from 'zod';
import { isValidFdiTooth } from '../../utils/dental.util.js';

export const createSessionSchema = z.object({
  patientId: z.string().uuid(),
  treatmentPlanId: z.string().uuid().optional().nullable(),
  workPerformed: z.enum([
    'SOINS_CONSERVATEURS',
    'ORTHOPEDIE_DENTO_FACIALE',
    'IMPLANTS',
    'CHIRURGIE',
    'PARODONTOLOGIE',
    'PROTHESE_FIXE',
    'PROTHESE_AMOVIBLE',
    'BLANCHIMENT',
    'TRAITEMENT_MEDICAMENTEUX',
  ]),
  toothFdi: z
    .number()
    .int()
    .refine(isValidFdiTooth, {
      message: 'Invalid FDI tooth code (allowed: 11-18, 21-28, 31-38, 41-48, 51-55, 61-65, 71-75, 81-85)',
    })
    .optional()
    .nullable(),
  progressNotes: z.string().trim().min(1, 'Progress notes are required').max(4000),
  postOpInstructions: z.string().trim().max(2000).optional().nullable(),
  nextSessionDateFixed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
});
