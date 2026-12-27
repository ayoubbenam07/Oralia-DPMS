import { Router } from 'express';
import * as sessionsController from './sessions.controller.js';
import { createSessionSchema } from './sessions.validation.js';
import { authenticate, staffOrPatient } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/rbac.middleware.js';
import { validate, uuidParam } from '../../middlewares/validate.middleware.js';

const router = Router();

router.post('/', authenticate, requireRole('DENTIST', 'INFORMATICIENNE'), validate(createSessionSchema), sessionsController.createSession);
router.get('/patient/:patientId', authenticate, staffOrPatient, uuidParam('patientId'), sessionsController.getPatientSessions);
router.patch('/:id/archive', authenticate, requireRole('DENTIST', 'INFORMATICIENNE'), uuidParam('id'), sessionsController.archiveSession);

export default router;
