import { z } from 'zod';

/**
 * Schema for creating a new patient (C3: surname, firstName, telephone required).
 */
export const createPatientSchema = z.object({
  surname: z.string().min(1, 'Surname is required'),
  firstName: z.string().min(1, 'First name is required'),
  telephone: z.string().min(1, 'Telephone is required'),
  isNewPatient: z.boolean().default(true),
});

/**
 * Schema for upserting a medical alert (C6: L'Anamnèse — Patients à risque).
 */
export const updateMedicalAlertSchema = z.object({
  hasHeartProblem: z.boolean().optional(),
  hasDiabetes: z.boolean().optional(),
  hasHighBloodPressure: z.boolean().optional(),
  otherConditions: z.string().nullable().optional(),
  isTreatmentSuspended: z.boolean().optional(),
  suspensionReason: z.string().nullable().optional(),
});

/**
 * Schema for searching/filtering patients with pagination.
 */
export const searchPatientsQuery = z.object({
  search: z.string().optional(),
  isNewPatient: z.coerce.boolean().optional(),
  hasRiskAlert: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});
