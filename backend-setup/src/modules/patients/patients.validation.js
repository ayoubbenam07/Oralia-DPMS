import { z } from 'zod';

export const createPatientSchema = z.object({
  surname: z.string().trim().min(1, 'Surname is required').max(120),
  firstName: z.string().trim().min(1, 'First name is required').max(120),
  telephone: z.string().trim().min(1, 'Telephone is required').max(30),
  phoneShared: z.boolean().default(false),
  dateOfBirth: z.coerce.date().optional().nullable(),
  sex: z.enum(['M', 'F']).optional().nullable(),
  address: z.string().trim().max(250).optional().nullable(),
  commune: z.string().trim().max(120).optional().nullable(),
  emergencyContactName: z.string().trim().max(120).optional().nullable(),
  emergencyContactPhone: z.string().trim().max(30).optional().nullable(),
  noSmartphone: z.boolean().default(false),
  isNewPatient: z.boolean().default(true),
});

export const updatePatientSchema = createPatientSchema.partial();

export const updateMedicalAlertSchema = z.object({
  hasHeartProblem: z.boolean().optional(),
  heartControlled: z.boolean().nullable().optional(),
  hasDiabetes: z.boolean().optional(),
  diabetesControlled: z.boolean().nullable().optional(),
  hasHighBloodPressure: z.boolean().optional(),
  hypertensionControlled: z.boolean().nullable().optional(),
  allergies: z.array(z.string().trim().min(1).max(100)).max(50).optional(),
  allergiesControlled: z.boolean().nullable().optional(),
  hasAnticoagulants: z.boolean().optional(),
  anticoagulantsControlled: z.boolean().nullable().optional(),
  isPregnant: z.boolean().optional(),
  pregnancyControlled: z.boolean().nullable().optional(),
  otherConditions: z.string().trim().max(1000).nullable().optional(),
  otherControlled: z.boolean().nullable().optional(),
  isTreatmentSuspended: z.boolean().optional(),
  suspensionReason: z.string().trim().max(500).nullable().optional(),
  changeNote: z.string().trim().max(500).nullable().optional(),
});

export const searchPatientsQuery = z.object({
  search: z.string().trim().max(120).optional(),
  isNewPatient: z.coerce.boolean().optional(),
  hasRiskAlert: z.coerce.boolean().optional(),
  includeArchived: z.coerce.boolean().optional().default(false),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const duplicateCheckQuery = z.object({
  telephone: z.string().trim().max(30).optional(),
  surname: z.string().trim().max(120).optional(),
  firstName: z.string().trim().max(120).optional(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const oraliaConsentSchema = z.object({
  accepted: z.boolean(),
  withdrawnAt: z.coerce.date().optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});
