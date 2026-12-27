import { z } from 'zod';

const LEGACY_TO_ENUM = {
  HOLIDAY_ANNOUNCEMENT: 'CONGES_ANNUELS',
  SCHEDULE_CHANGE: 'HORAIRES_SPECIAUX',
  HEALTH_TIP: 'CONSEIL_SANTE',
  FAQ: 'FAQ',
  'Congés annuels': 'CONGES_ANNUELS',
  'Fermeture exceptionnelle': 'FERMETURE_EXCEPTIONNELLE',
  'Horaires spéciaux': 'HORAIRES_SPECIAUX',
  'Conseil santé': 'CONSEIL_SANTE',
  CONGES_ANNUELS: 'CONGES_ANNUELS',
  FERMETURE_EXCEPTIONNELLE: 'FERMETURE_EXCEPTIONNELLE',
  HORAIRES_SPECIAUX: 'HORAIRES_SPECIAUX',
  CONSEIL_SANTE: 'CONSEIL_SANTE',
};

export const BroadcastTypeSchema = z
  .string()
  .transform((val) => LEGACY_TO_ENUM[val] ?? val)
  .pipe(
    z.enum([
      'CONGES_ANNUELS',
      'FERMETURE_EXCEPTIONNELLE',
      'HORAIRES_SPECIAUX',
      'CONSEIL_SANTE',
      'FAQ',
    ])
  );

export const createBroadcastSchema = z.object({
  type: BroadcastTypeSchema,
  title: z.string().trim().min(1, 'Title is required').max(200),
  content: z.string().trim().min(1, 'Content is required').max(4000),
  holidayStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  holidayEndDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  blocksAgenda: z.boolean().optional(),
  isPinnedOnMobile: z.boolean().default(true),
});

export const broadcastsQuerySchema = z.object({
  type: BroadcastTypeSchema.optional(),
  isPinnedOnly: z.coerce.boolean().optional(),
});
