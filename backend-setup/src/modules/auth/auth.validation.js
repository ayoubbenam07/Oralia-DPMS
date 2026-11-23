import { z } from 'zod';

/**
 * Schema for staff login request body.
 * Requires username (min 2 chars) and password (min 4 chars).
 */
export const staffLoginSchema = z.object({
  username: z.string().min(2, 'Username must be at least 2 characters'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

/**
 * Schema for patient login request body.
 * Patients authenticate via surname + firstName + telephone (no password).
 */
export const patientLoginSchema = z.object({
  surname: z.string().min(1, 'Surname is required'),
  firstName: z.string().min(1, 'First name is required'),
  telephone: z.string().min(8, 'Telephone must be at least 8 characters'),
});

/**
 * Schema for updating a patient's FCM push token.
 */
export const fcmTokenSchema = z.object({
  fcmToken: z.string().min(10, 'FCM token must be at least 10 characters'),
});
