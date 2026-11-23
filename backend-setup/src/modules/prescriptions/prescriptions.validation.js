import { z } from 'zod';

export const createPrescriptionSchema = z.object({
  patientId: z.string().uuid(),
  clinicalSessionId: z.string().uuid().optional().nullable(),
  medicationsJson: z
    .array(
      z.object({
        name: z.string().min(1, 'Medication name is required'),
        dosage: z.string().min(1, 'Dosage is required'),
        durationDays: z.number().int().positive('Duration must be positive'),
      })
    )
    .min(1, 'At least one medication is required'),
  careInstructions: z.string().optional().nullable(),
});

