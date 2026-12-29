import { z } from 'zod';

const StaffRoleEnum = z.enum(['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST', 'ASSISTANT']);

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  username: z.string().trim().min(2).max(60).regex(/^[a-zA-Z0-9._-]+$/),
  role: StaffRoleEnum,
  pcStation: z.string().trim().min(1).max(60),
  temporaryPassword: z.string().min(8).max(200),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'DISABLED']),
});

export const securityPolicySchema = z.object({
  idleLockMinutes: z.number().int().min(1).max(120),
  maxFailedAttempts: z.number().int().min(3).max(20),
  lockDurationMinutes: z.number().int().min(1).max(1440).optional(),
  minPasswordLength: z.number().int().min(8).max(128),
});

export const permissionMatrixSchema = z.record(
  StaffRoleEnum,
  z.record(z.string().min(1).max(64), z.boolean())
);

export const backupLogSchema = z.object({
  backupType: z.string().trim().min(1).max(64).default('MANUAL'),
  status: z.enum(['STARTED', 'COMPLETED', 'FAILED']).default('COMPLETED'),
  filePath: z.string().trim().max(256).optional().nullable(),
  sizeBytes: z.number().int().nonnegative().optional().nullable(),
  checksumSha256: z.string().trim().max(128).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});
