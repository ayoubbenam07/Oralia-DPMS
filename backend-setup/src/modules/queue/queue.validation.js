import { z } from 'zod';

/**
 * Schema for checking in a patient to the live waiting room queue.
 */
export const checkInSchema = z.object({
  patientId: z.string().uuid('Invalid patient ID'),
  appointmentId: z.string().uuid('Invalid appointment ID').optional(),
  isEmergency: z.boolean().default(false),
  isNewPatientPriority: z.boolean().default(false),
  estimatedDurationMins: z.number().int().default(18),
});

/**
 * Schema for reordering queue items (drag-and-drop by receptionist/dentist).
 */
export const reorderSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().uuid('Invalid queue item ID'),
      queuePosition: z.number().int().positive('Queue position must be positive'),
    }),
  ),
});

/**
 * Schema for updating a queue item's status.
 */
export const updateQueueStatusSchema = z.object({
  status: z.enum([
    'WAITING_IN_CLINIC',
    'STEPPED_OUT',
    'CALLED_BACK',
    'IN_CHAIR',
    'DONE',
  ]),
});
