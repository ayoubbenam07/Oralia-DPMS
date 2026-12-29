import { z } from 'zod';

const legacyMedSchema = z.object({
  name: z.string().min(1, 'Medication name is required'),
  dosage: z.string().min(1, 'Dosage is required'),
  durationDays: z.number().int().positive('Duration must be positive'),
});

const richMedItemSchema = z.object({
  id: z.string().optional(),
  medication: z.string().min(1),
  dosage: z.string().min(1),
  frequency: z.string().optional().default(''),
  duration: z.string().optional().default(''),
  instructions: z.string().optional().default(''),
  classTag: z.string().optional().default('OTHER'),
});

export const createPrescriptionSchema = z
  .object({
    patientId: z.string().uuid(),
    clinicalSessionId: z.string().uuid().optional().nullable(),
    medicationsJson: z.array(legacyMedSchema).optional(),
    items: z.array(richMedItemSchema).optional(),
    careInstructions: z.string().optional().nullable(),
    dentistConfirmedAllergyOverride: z.boolean().optional().default(false),
    notes: z.string().optional().nullable(),
  })
  .refine(
    (data) =>
      (Array.isArray(data.medicationsJson) && data.medicationsJson.length > 0) ||
      (Array.isArray(data.items) && data.items.length > 0),
    { message: 'At least one medication is required' }
  );
