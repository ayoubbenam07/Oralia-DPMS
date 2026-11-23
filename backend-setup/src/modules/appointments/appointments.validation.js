import { z } from 'zod';

/**
 * Schema for staff creating an appointment booking.
 */
export const staffBookingSchema = z.object({
  patientId: z.string().uuid('Invalid patient ID'),
  treatmentPlanId: z.string().uuid('Invalid treatment plan ID').optional(),
  appointmentDate: z.coerce.date({ required_error: 'Appointment date is required' }),
  shift: z.enum(['MORNING_4H', 'AFTERNOON_3H']).default('MORNING_4H'),
  exactSlotTime: z.coerce.date().optional(),
  isNewPatientSlot: z.boolean().default(false),
  progressNote: z.string().optional(),
});

/**
 * Schema for new patient self-booking (public route).
 */
export const newPatientBookingSchema = z.object({
  surname: z.string().min(1, 'Surname is required'),
  firstName: z.string().min(1, 'First name is required'),
  telephone: z.string().min(1, 'Telephone is required'),
  appointmentDate: z.coerce.date({ required_error: 'Appointment date is required' }),
  shift: z.enum(['MORNING_4H', 'AFTERNOON_3H']).default('MORNING_4H'),
});

/**
 * Schema for updating appointment status.
 */
export const updateStatusSchema = z.object({
  status: z.enum(['CHECKED_IN', 'COMPLETED', 'NO_SHOW', 'CANCELLED']),
});

/**
 * Schema for querying appointments by date.
 */
export const appointmentsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format').optional(),
});
