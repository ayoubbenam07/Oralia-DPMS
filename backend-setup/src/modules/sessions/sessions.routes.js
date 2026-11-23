import { Router } from 'express';
import * as sessionsController from './sessions.controller.js';
import { createSessionSchema } from './sessions.validation.js';
import { authenticate, staffOrPatient } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';

const router = Router();

// POST /sessions — DENTIST, INFORMATICIENNE
router.post(
  '/',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(createSessionSchema),
  sessionsController.createSession
);

// GET /sessions/patient/:patientId — ALL STAFF, PATIENT (own)
router.get(
  '/patient/:patientId',
  authenticate,
  staffOrPatient,
  sessionsController.getPatientSessions
);

export default router;

