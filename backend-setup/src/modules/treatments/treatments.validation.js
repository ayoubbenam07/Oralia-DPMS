import { z } from 'zod';

const WorkCategory = z.enum([
  'SOINS_CONSERVATEURS',
  'ORTHOPEDIE_DENTO_FACIALE',
  'IMPLANTS',
  'CHIRURGIE',
  'PARODONTOLOGIE',
  'PROTHESE_FIXE',
  'PROTHESE_AMOVIBLE',
  'BLANCHIMENT',
  'TRAITEMENT_MEDICAMENTEUX',
]);

/**
 * Schema for creating a new treatment plan.
 */
export const createTreatmentSchema = z.object({
  patientId: z.string().uuid('Invalid patient ID'),
  workCategory: WorkCategory,
  oralProposalNotes: z.string().nullable().optional(),
  totalPriceDA: z.number().int().positive('Total price must be a positive integer'),
});

/**
 * Schema for updating an existing treatment plan.
 */
export const updateTreatmentSchema = z.object({
  progressSummary: z.string().optional(),
  oralProposalNotes: z.string().optional(),
  workCategory: WorkCategory.optional(),
  isCompleted: z.boolean().optional(),
});
