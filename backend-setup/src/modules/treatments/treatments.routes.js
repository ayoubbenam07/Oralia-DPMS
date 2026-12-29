import { Router } from 'express';
import { authenticate, staffOrPatient } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/rbac.middleware.js';
import { validate, uuidParam } from '../../middlewares/validate.middleware.js';
import {
  createTreatmentSchema,
  updateTreatmentSchema,
  treatmentPlanItemInput,
  updateTreatmentItemSchema,
} from './treatments.validation.js';
import * as treatmentsController from './treatments.controller.js';

const router = Router();

router.post('/', authenticate, requireRole('DENTIST', 'INFORMATICIENNE'), validate(createTreatmentSchema), treatmentsController.createTreatment);
router.get('/patient/:patientId', authenticate, staffOrPatient, uuidParam('patientId'), treatmentsController.getPatientTreatments);
router.patch('/:id', authenticate, requireRole('DENTIST', 'INFORMATICIENNE'), uuidParam('id'), validate(updateTreatmentSchema), treatmentsController.updateTreatment);
router.patch('/:id/archive', authenticate, requireRole('DENTIST', 'INFORMATICIENNE'), uuidParam('id'), treatmentsController.archiveTreatmentPlan);
router.post('/:id/items', authenticate, requireRole('DENTIST', 'INFORMATICIENNE'), uuidParam('id'), validate(treatmentPlanItemInput), treatmentsController.addTreatmentPlanItem);
router.patch('/items/:itemId', authenticate, requireRole('DENTIST', 'INFORMATICIENNE'), uuidParam('itemId'), validate(updateTreatmentItemSchema), treatmentsController.updateTreatmentPlanItem);

export default router;
