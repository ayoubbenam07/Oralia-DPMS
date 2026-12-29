import { Router } from 'express';
import * as prescriptionsController from './prescriptions.controller.js';
import { createPrescriptionSchema } from './prescriptions.validation.js';
import { authenticate, patientOnly } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';

const router = Router();

// GET /prescriptions — DENTIST, INFORMATICIENNE
router.get(
  '/',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  prescriptionsController.listPrescriptions
);

// GET /prescriptions/patient/:patientId — DENTIST, INFORMATICIENNE
router.get(
  '/patient/:patientId',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  prescriptionsController.listPrescriptions
);

// POST /prescriptions — DENTIST, INFORMATICIENNE
router.post(
  '/',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(createPrescriptionSchema),
  prescriptionsController.createPrescription
);

// PATCH /prescriptions/:id/printed — DENTIST, INFORMATICIENNE
router.patch(
  '/:id/printed',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  prescriptionsController.markPrescriptionPrinted
);

// GET /prescriptions/my — PATIENT
router.get(
  '/my',
  authenticate,
  patientOnly,
  prescriptionsController.getMyPrescriptions
);

export default router;
