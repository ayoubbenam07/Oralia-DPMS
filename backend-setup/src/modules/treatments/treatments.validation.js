import { z } from 'zod';
import { isValidFdiTooth } from '../../utils/dental.util.js';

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

export const toothFdiSchema = z
  .number()
  .int()
  .refine(isValidFdiTooth, { message: 'Invalid FDI tooth code (allowed: 11-18, 21-28, 31-38, 41-48, 51-55, 61-65, 71-75, 81-85)' });

export const treatmentPlanItemInput = z.object({
  clinicActId: z.string().uuid().optional().nullable(),
  actName: z.string().trim().min(1).max(160),
  toothFdi: toothFdiSchema.optional().nullable(),
  priceDa: z.number().int().nonnegative(),
  status: z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).default('PLANNED'),
  sortOrder: z.number().int().nonnegative().default(0),
});

export const createTreatmentSchema = z.object({
  patientId: z.string().uuid('Invalid patient ID'),
  workCategory: WorkCategory,
  oralProposalNotes: z.string().trim().max(1000).nullable().optional(),
  totalPriceDA: z.number().int().positive('Total price must be a positive integer'),
  sessionsPlanned: z.number().int().positive().max(100).default(1),
  items: z.array(treatmentPlanItemInput).max(50).optional(),
});

export const updateTreatmentSchema = z.object({
  progressSummary: z.string().trim().max(240).optional(),
  oralProposalNotes: z.string().trim().max(1000).optional(),
  workCategory: WorkCategory.optional(),
  sessionsPlanned: z.number().int().positive().max(100).optional(),
  sessionsDone: z.number().int().nonnegative().max(100).optional(),
  isCompleted: z.boolean().optional(),
});

export const updateTreatmentItemSchema = treatmentPlanItemInput.partial();
