import { z } from 'zod';

export const createPaymentSchema = z
  .object({
    patientId: z.string().uuid(),
    treatmentPlanId: z.string().uuid(),
    clinicalSessionId: z.string().uuid().optional().nullable(),
    amountPaidDA: z.number().int().positive().optional().nullable(),
    codedNote: z.string().trim().max(32).optional().nullable(),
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
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (expected YYYY-MM-DD)').optional(),
});

export const cancellationRequestSchema = z.object({
  reason: z.string().trim().min(1).max(500),
});

export const cancellationReviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  reason: z.string().trim().min(1).max(500),
});

export const receiptArchiveQuery = z.object({
  search: z.string().trim().max(120).optional().default(''),
});
