import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { authenticate, patientOnly } from '../../middlewares/auth.middleware.js';
import { staffLoginSchema, patientLoginSchema, fcmTokenSchema } from './auth.validation.js';
import * as authController from './auth.controller.js';

const router = Router();

// Public routes
router.post('/staff/login', validate(staffLoginSchema), authController.staffLogin);
router.post('/patient/login', validate(patientLoginSchema), authController.patientLogin);

// Protected patient routes
router.patch('/patient/fcm-token', authenticate, patientOnly, validate(fcmTokenSchema), authController.updateFcmToken);

export default router;
