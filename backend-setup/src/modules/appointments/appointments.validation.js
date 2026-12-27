import { z } from 'zod';

export const staffBookingSchema = z.object({
  patientId: z.string().uuid('Invalid patient ID'),
  treatmentPlanId: z.string().uuid('Invalid treatment plan ID').optional().nullable(),
  appointmentDate: z.coerce.date({ required_error: 'Appointment date is required' }),
  shift: z.enum(['MORNING_4H', 'AFTERNOON_3H']).default('MORNING_4H'),
  exactSlotTime: z.coerce.date().optional().nullable(),
  isEmergency: z.boolean().default(false),
  isNewPatientSlot: z.boolean().default(false),
  progressNote: z.string().trim().max(500).optional().nullable(),
  rescheduledFromId: z.string().uuid('Invalid source appointment ID').optional().nullable(),
});

export const newPatientBookingSchema = z.object({
  surname: z.string().trim().min(1, 'Surname is required').max(120),
  firstName: z.string().trim().min(1, 'First name is required').max(120),
  telephone: z.string().trim().min(8, 'Telephone must be at least 8 characters').max(30),
  appointmentDate: z.coerce.date({ required_error: 'Appointment date is required' }),
  shift: z.enum(['MORNING_4H', 'AFTERNOON_3H']).default('MORNING_4H'),
});

export const updateStatusSchema = z.object({
  status: z.enum(['CHECKED_IN', 'COMPLETED', 'NO_SHOW', 'CANCELLED']),
  cancelReason: z.string().trim().max(500).optional().nullable(),
});

export const appointmentsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format').optional(),
});
