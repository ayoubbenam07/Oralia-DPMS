import { Router } from 'express';
import { authenticate, patientOnly, staffOrPatient } from '../../middlewares/auth.middleware.js';
import { requireRole, allStaff, queuePrivacyFilter } from '../../middlewares/rbac.middleware.js';
import { validate, uuidParam } from '../../middlewares/validate.middleware.js';
import { checkInSchema, reorderSchema, updateQueueStatusSchema } from './queue.validation.js';
import * as queueController from './queue.controller.js';

const router = Router();

router.get('/today', authenticate, allStaff, queueController.getTodayQueue);
router.get('/my-status', authenticate, patientOnly, queuePrivacyFilter, queueController.getMyQueueStatus);

router.post('/check-in', authenticate, requireRole('RECEPTIONIST', 'INFORMATICIENNE', 'DENTIST'), validate(checkInSchema), queueController.checkInPatient);
router.post('/emergency', authenticate, requireRole('RECEPTIONIST', 'INFORMATICIENNE', 'DENTIST'), validate(checkInSchema), queueController.insertEmergency);
router.patch('/reorder', authenticate, requireRole('RECEPTIONIST', 'DENTIST'), validate(reorderSchema), queueController.reorderQueue);
router.patch('/:id/step-out', authenticate, staffOrPatient, uuidParam('id'), queueController.stepOut);
router.post('/:id/callback', authenticate, requireRole('RECEPTIONIST', 'DENTIST'), uuidParam('id'), queueController.callbackPatient);

// Only DENTIST, INFORMATICIENNE, RECEPTIONIST may mutate queue item status (ASSISTANT is read-only)
router.patch('/:id/status', authenticate, requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'), uuidParam('id'), validate(updateQueueStatusSchema), queueController.updateQueueItemStatus);

export default router;
