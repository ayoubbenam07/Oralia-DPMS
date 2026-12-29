import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { authenticate, patientOnly, staffOnly } from '../../middlewares/auth.middleware.js';
import { authRateLimiter } from '../../middlewares/rateLimit.middleware.js';
import {
  staffLoginSchema,
  staffRefreshSchema,
  staffChangePasswordSchema,
  staffResetRequestSchema,
  patientLoginSchema,
  fcmTokenSchema,
} from './auth.validation.js';
import * as authController from './auth.controller.js';

const router = Router();

// Public routes (rate-limited)
router.post('/staff/login', authRateLimiter, validate(staffLoginSchema), authController.staffLogin);
router.post('/staff/refresh', authRateLimiter, validate(staffRefreshSchema), authController.refreshStaffSession);
router.post('/staff/reset-request', authRateLimiter, validate(staffResetRequestSchema), authController.requestPasswordReset);
router.post('/patient/login', authRateLimiter, validate(patientLoginSchema), authController.patientLogin);

// Protected staff session routes
router.post('/staff/logout', authenticate, staffOnly, authController.logoutStaff);
router.post('/staff/change-password', authenticate, staffOnly, validate(staffChangePasswordSchema), authController.changeStaffPassword);

// Protected patient routes
router.patch('/patient/fcm-token', authenticate, patientOnly, validate(fcmTokenSchema), authController.updateFcmToken);

export default router;
