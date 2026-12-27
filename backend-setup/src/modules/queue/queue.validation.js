import { z } from 'zod';

export const checkInSchema = z.object({
  patientId: z.string().uuid('Invalid patient ID'),
  appointmentId: z.string().uuid('Invalid appointment ID').optional().nullable(),
  isEmergency: z.boolean().default(false),
  isNewPatientPriority: z.boolean().default(false),
  estimatedDurationMins: z.number().int().min(5).max(180).default(18),
});

export const reorderSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid('Invalid queue item ID'),
        queuePosition: z.number().int().positive('Queue position must be positive'),
      })
    )
    .min(1)
    .max(200),
});

export const updateQueueStatusSchema = z.object({
  status: z.enum([
    'WAITING_IN_CLINIC',
    'STEPPED_OUT',
    'CALLED_BACK',
    'IN_CHAIR',
    'DONE',
  ]),
});
