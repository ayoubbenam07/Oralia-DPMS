import { Router } from 'express';
import { authenticate, staffOrPatient } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { createTreatmentSchema, updateTreatmentSchema } from './treatments.validation.js';
import * as treatmentsController from './treatments.controller.js';

const router = Router();

// POST / — Create a new treatment plan (DENTIST, INFORMATICIENNE)
router.post(
  '/',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(createTreatmentSchema),
  treatmentsController.createTreatment,
);

// GET /patient/:patientId — Get treatments for a patient (staff sees all, patient sees own only)
router.get(
  '/patient/:patientId',
  authenticate,
  staffOrPatient,
  treatmentsController.getPatientTreatments,
);

// PATCH /:id — Update a treatment plan (DENTIST, INFORMATICIENNE)
router.patch(
  '/:id',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(updateTreatmentSchema),
  treatmentsController.updateTreatment,
);

export default router;
