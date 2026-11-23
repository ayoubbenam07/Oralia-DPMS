import { z } from 'zod';

export const createPaymentSchema = z
  .object({
    patientId: z.string().uuid(),
    treatmentPlanId: z.string().uuid(),
    clinicalSessionId: z.string().uuid().optional().nullable(),
    amountPaidDA: z.number().int().positive().optional().nullable(),
    codedNote: z.string().optional().nullable(),
    paymentMethod: z.enum(['CASH', 'BARIDI_MOB']).default('CASH'),
  })
  .refine(
    (data) => (data.amountPaidDA && data.amountPaidDA > 0) || (data.codedNote && data.codedNote.trim().length > 0),
    {
      message: 'Either amountPaidDA or codedNote (e.g., V1, V5) must be provided',
      path: ['amountPaidDA'],
    }
  );

export const paymentTotalsQuery = z.object({
  period: z.enum(['daily', 'weekly', 'monthly']).default('daily'),
  date: z.string().optional(),
});

