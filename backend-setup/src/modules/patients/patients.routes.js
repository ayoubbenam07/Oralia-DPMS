import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole, allStaff } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery, uuidParam } from '../../middlewares/validate.middleware.js';
import {
  createPatientSchema,
  updatePatientSchema,
  updateMedicalAlertSchema,
  searchPatientsQuery,
  duplicateCheckQuery,
  oraliaConsentSchema,
} from './patients.validation.js';
import * as patientsController from './patients.controller.js';

const router = Router();

router.get('/', authenticate, allStaff, validateQuery(searchPatientsQuery), patientsController.searchPatients);
router.get('/duplicates', authenticate, requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'), validateQuery(duplicateCheckQuery), patientsController.findDuplicateCandidates);
router.post('/', authenticate, requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'), validate(createPatientSchema), patientsController.createPatient);
router.get('/:id', authenticate, allStaff, uuidParam('id'), patientsController.getPatientById);
router.patch('/:id', authenticate, requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'), uuidParam('id'), validate(updatePatientSchema), patientsController.updatePatient);
router.patch('/:id/archive', authenticate, requireRole('DENTIST', 'INFORMATICIENNE'), uuidParam('id'), patientsController.archivePatient);

router.put('/:id/medical-alert', authenticate, requireRole('DENTIST', 'INFORMATICIENNE'), uuidParam('id'), validate(updateMedicalAlertSchema), patientsController.upsertMedicalAlert);
router.get('/:id/medical-alert/history', authenticate, requireRole('DENTIST', 'INFORMATICIENNE', 'ASSISTANT'), uuidParam('id'), patientsController.getMedicalAlertHistory);

router.post('/:id/oralia-consent', authenticate, requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'), uuidParam('id'), validate(oraliaConsentSchema), patientsController.recordOraliaConsent);
router.get('/:id/oralia-consent', authenticate, requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'), uuidParam('id'), patientsController.getOraliaConsents);

export default router;
