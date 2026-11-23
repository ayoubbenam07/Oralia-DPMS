import { Router } from 'express';
import * as broadcastsController from './broadcasts.controller.js';
import { createBroadcastSchema } from './broadcasts.validation.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';

const router = Router();

// GET /broadcasts — Public / PATIENT / ALL STAFF
router.get('/', broadcastsController.getBroadcasts);

// POST /broadcasts — DENTIST, INFORMATICIENNE
router.post(
  '/',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(createBroadcastSchema),
  broadcastsController.createBroadcast
);

export default router;

