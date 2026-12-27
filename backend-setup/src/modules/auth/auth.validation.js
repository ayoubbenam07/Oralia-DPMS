import { z } from 'zod';

export const staffLoginSchema = z.object({
  username: z.string().trim().min(2, 'Username must be at least 2 characters').max(80),
  password: z.string().min(4, 'Password must be at least 4 characters').max(200),
});

export const staffRefreshSchema = z.object({
  refreshToken: z.string().min(32, 'Invalid refresh token').max(512),
});

export const staffChangePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200).optional(),
  newPassword: z
    .string()
    .min(8, 'New password is too short')
    .max(200)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one digit'),
});

export const staffResetRequestSchema = z.object({
  username: z.string().trim().min(2).max(80),
});

export const patientLoginSchema = z.object({
  surname: z.string().trim().min(1, 'Surname is required').max(120),
  firstName: z.string().trim().min(1, 'First name is required').max(120),
  telephone: z.string().trim().min(8, 'Telephone must be at least 8 characters').max(30),
});

export const fcmTokenSchema = z.object({
  fcmToken: z.string().trim().min(10, 'FCM token must be at least 10 characters').max(1024),
});
