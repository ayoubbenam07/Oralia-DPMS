import { z } from 'zod';

export const createPatientSchema = z.object({
  surname: z.string().min(1, 'Surname is required'),
  firstName: z.string().min(1, 'First name is required'),
  telephone: z.string().min(1, 'Telephone is required'),
  birthDate: z.string().optional().nullable(),
  gender: z.enum(['M', 'F']).optional().nullable(),
  address: z.string().optional().nullable(),
  commune: z.string().optional().nullable(),
  profession: z.string().optional().nullable(),
  oraliaConsent: z.boolean().optional().default(false),
  isNewPatient: z.boolean().default(true),
});

export const updateMedicalAlertSchema = z.object({
  hasHeartProblem: z.boolean().optional(),
  hasDiabetes: z.boolean().optional(),
  hasHighBloodPressure: z.boolean().optional(),
  hasBleedingDisorder: z.boolean().optional(),
  isPregnant: z.boolean().optional(),
  currentMedications: z.string().nullable().optional(),
  otherConditions: z.string().nullable().optional(),
  isTreatmentSuspended: z.boolean().optional(),
  suspensionReason: z.string().nullable().optional(),
});

export const updateAnamnesisSchema = z.object({
  anamnesis: updateMedicalAlertSchema,
  allergies: z
    .array(
      z.object({
        substance: z.string().min(1),
        classTag: z.string().default('OTHER'),
        severity: z.enum(['HIGH', 'MODERATE']).default('MODERATE'),
        reaction: z.string().optional().default(''),
        recordedBy: z.string().optional(),
      })
    )
    .default([]),
});

export const updateToothSchema = z.object({
  condition: z.string().min(1),
  surfaces: z.array(z.string()).default([]),
  notes: z.string().optional().default(''),
  history: z.array(z.record(z.string(), z.any())).optional().default([]),
});

export const updatePerioSchema = z.object({
  sites: z.array(
    z.object({
      fdi: z.number().int(),
      pocketDepths: z.array(z.number().int()).length(6),
      bleeding: z.boolean(),
      mobility: z.number().int().min(0).max(3),
      recessionMm: z.number().int().min(0),
    })
  ),
});

export const addHistorySchema = z.object({
  date: z.string().optional(),
  act: z.string().min(1),
  category: z.string().optional().default('SOINS_CONSERVATEURS'),
  notes: z.string().optional().default(''),
});

export const addImagingSchema = z.object({
  title: z.string().min(1),
  modality: z.string().min(1),
  date: z.string().optional(),
  toothFdi: z.number().int().optional().nullable(),
  notes: z.string().optional().default(''),
  uploadedBy: z.string().optional(),
});

export const addDocumentSchema = z.object({
  title: z.string().min(1),
  type: z.string().min(1),
  signed: z.boolean().optional().default(false),
  createdBy: z.string().optional(),
  notes: z.string().optional().nullable(),
});

export const addCommunicationSchema = z.object({
  channel: z.string().min(1),
  direction: z.string().optional().default('OUTBOUND'),
  subject: z.string().min(1),
  message: z.string().min(1),
  status: z.string().optional().default('DELIVERED'),
  author: z.string().optional(),
});

export const upsertNoteTaskSchema = z.object({
  id: z.string().optional(),
  kind: z.enum(['NOTE', 'TASK']).default('TASK'),
  title: z.string().min(1),
  body: z.string().optional().default(''),
  dueDate: z.string().optional().nullable(),
  assignedTo: z.string().optional().nullable(),
  done: z.boolean().default(false),
  author: z.string().optional(),
});

export const addFamilyLinkSchema = z.object({
  relatedPatientId: z.string().min(1),
  relation: z.string().min(1),
});

export const updateStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'ARCHIVED']),
});

export const mergeDuplicatesSchema = z.object({
  primaryId: z.string().min(1),
  secondaryId: z.string().min(1),
});

export const importPaperSchema = z.object({
  rows: z
    .array(
      z.object({
        surname: z.string().min(1),
        firstName: z.string().min(1),
        telephone: z.string().min(1),
        notes: z.string().optional(),
      })
    )
    .min(1),
});

export const searchPatientsQuery = z.object({
  search: z.string().optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED', 'ALL']).optional(),
  isNewPatient: z.coerce.boolean().optional(),
  hasRiskAlert: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(50),
});
