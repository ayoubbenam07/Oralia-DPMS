import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole, allStaff } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery } from '../../middlewares/validate.middleware.js';
import {
  addCommunicationSchema,
  addDocumentSchema,
  addFamilyLinkSchema,
  addHistorySchema,
  addImagingSchema,
  createPatientSchema,
  importPaperSchema,
  mergeDuplicatesSchema,
  searchPatientsQuery,
  updateAnamnesisSchema,
  updateMedicalAlertSchema,
  updatePerioSchema,
  updateStatusSchema,
  updateToothSchema,
  upsertNoteTaskSchema,
} from './patients.validation.js';
import * as patientsController from './patients.controller.js';

const router = Router();

// Static routes MUST precede /:id
router.get(
  '/duplicates/list',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  patientsController.listDuplicateCandidates
);

router.post(
  '/duplicates/merge',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(mergeDuplicatesSchema),
  patientsController.mergePatients
);

router.post(
  '/import-paper',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(importPaperSchema),
  patientsController.importPaperRecords
);

// GET / — Search patients (all staff)
router.get(
  '/',
  authenticate,
  allStaff,
  validateQuery(searchPatientsQuery),
  patientsController.searchPatients
);

// POST / — Create a new patient (DENTIST, INFORMATICIENNE, RECEPTIONIST)
router.post(
  '/',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'),
  validate(createPatientSchema),
  patientsController.createPatient
);

// GET /:id — Get patient full profile (all staff, role-filtered in service)
router.get('/:id', authenticate, allStaff, patientsController.getPatientById);

router.patch(
  '/:id/status',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(updateStatusSchema),
  patientsController.updatePatientStatus
);

// PUT /:id/medical-alert — Legacy endpoint kept compatible
router.put(
  '/:id/medical-alert',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(updateMedicalAlertSchema),
  patientsController.upsertMedicalAlert
);

router.put(
  '/:id/anamnesis',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(updateAnamnesisSchema),
  patientsController.updateAnamnesis
);

router.put(
  '/:id/odontogram/:fdi',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(updateToothSchema),
  patientsController.upsertToothRecord
);

router.put(
  '/:id/perio',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(updatePerioSchema),
  patientsController.upsertPerioSites
);

router.post(
  '/:id/history',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(addHistorySchema),
  patientsController.addClinicalHistory
);

router.post(
  '/:id/imaging',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE', 'ASSISTANT'),
  validate(addImagingSchema),
  patientsController.addImagingItem
);

router.post(
  '/:id/documents',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'),
  validate(addDocumentSchema),
  patientsController.addDocument
);

router.post(
  '/:id/communications',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'),
  validate(addCommunicationSchema),
  patientsController.addCommunication
);

router.post(
  '/:id/notes-tasks',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE', 'ASSISTANT'),
  validate(upsertNoteTaskSchema),
  patientsController.upsertNoteTask
);

router.post(
  '/:id/family',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(addFamilyLinkSchema),
  patientsController.addFamilyLink
);

export default router;
