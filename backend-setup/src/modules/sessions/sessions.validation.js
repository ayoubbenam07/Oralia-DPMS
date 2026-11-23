import { z } from 'zod';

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
  progressNotes: z.string().min(1, 'Progress notes are required'),
  postOpInstructions: z.string().optional().nullable(),
  nextSessionDateFixed: z.string().optional().nullable(),
});

