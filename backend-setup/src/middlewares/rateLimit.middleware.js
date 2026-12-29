import { rateLimit } from 'express-rate-limit';

const isTestEnv = process.env.NODE_ENV === 'test';

/**
 * Rate limiter for authentication endpoints (staff & patient login, password reset).
 * Complements DB-backed account lockout (5 failed attempts -> 15-minute lock).
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTestEnv ? 200 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

/**
 * Rate limiter for public booking endpoint to prevent spam bookings.
 */
export const publicBookingRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTestEnv ? 200 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many booking requests. Please try again later.' },
});
