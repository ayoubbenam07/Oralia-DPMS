import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole, allStaff } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery } from '../../middlewares/validate.middleware.js';
import { createPatientSchema, updateMedicalAlertSchema, searchPatientsQuery } from './patients.validation.js';
import * as patientsController from './patients.controller.js';

const router = Router();

// GET / — Search patients (all staff)
router.get(
  '/',
  authenticate,
  allStaff,
  validateQuery(searchPatientsQuery),
  patientsController.searchPatients,
);

// POST / — Create a new patient (DENTIST, INFORMATICIENNE, RECEPTIONIST)
router.post(
  '/',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'),
  validate(createPatientSchema),
  patientsController.createPatient,
);

// GET /:id — Get patient full profile (all staff)
router.get(
  '/:id',
  authenticate,
  allStaff,
  patientsController.getPatientById,
);

// PUT /:id/medical-alert — Upsert medical alert (DENTIST, INFORMATICIENNE)
router.put(
  '/:id/medical-alert',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(updateMedicalAlertSchema),
  patientsController.upsertMedicalAlert,
);

export default router;
