import { Router } from 'express';
import { authenticate, patientOnly, staffOrPatient } from '../../middlewares/auth.middleware.js';
import { requireRole, allStaff, queuePrivacyFilter } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { checkInSchema, reorderSchema, updateQueueStatusSchema } from './queue.validation.js';
import * as queueController from './queue.controller.js';

const router = Router();

// GET /today — Full queue for today (all staff)
router.get(
  '/today',
  authenticate,
  allStaff,
  queueController.getTodayQueue,
);

// GET /my-status — Patient's own queue status (privacy-filtered)
router.get(
  '/my-status',
  authenticate,
  patientOnly,
  queuePrivacyFilter,
  queueController.getMyQueueStatus,
);

// POST /check-in — Check in a patient (RECEPTIONIST, INFORMATICIENNE, DENTIST)
router.post(
  '/check-in',
  authenticate,
  requireRole('RECEPTIONIST', 'INFORMATICIENNE', 'DENTIST'),
  validate(checkInSchema),
  queueController.checkInPatient,
);

// POST /emergency — Insert emergency patient at position 1
router.post(
  '/emergency',
  authenticate,
  requireRole('RECEPTIONIST', 'INFORMATICIENNE', 'DENTIST'),
  validate(checkInSchema),
  queueController.insertEmergency,
);

// PATCH /reorder — Reorder queue items (RECEPTIONIST, DENTIST)
router.patch(
  '/reorder',
  authenticate,
  requireRole('RECEPTIONIST', 'DENTIST'),
  validate(reorderSchema),
  queueController.reorderQueue,
);

// PATCH /:id/step-out — Step out (patient or RECEPTIONIST)
router.patch(
  '/:id/step-out',
  authenticate,
  staffOrPatient,
  queueController.stepOut,
);

// POST /:id/callback — Call back a stepped-out patient (RECEPTIONIST, DENTIST)
router.post(
  '/:id/callback',
  authenticate,
  requireRole('RECEPTIONIST', 'DENTIST'),
  queueController.callbackPatient,
);

// PATCH /:id/status — Update queue item status (all staff)
router.patch(
  '/:id/status',
  authenticate,
  allStaff,
  validate(updateQueueStatusSchema),
  queueController.updateQueueItemStatus,
);

export default router;
