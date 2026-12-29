import { Router } from 'express';
import * as broadcastsController from './broadcasts.controller.js';
import { createBroadcastSchema, broadcastsQuerySchema } from './broadcasts.validation.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery } from '../../middlewares/validate.middleware.js';

const router = Router();

router.get('/', validateQuery(broadcastsQuerySchema), broadcastsController.getBroadcasts);
router.post('/', authenticate, requireRole('DENTIST', 'INFORMATICIENNE'), validate(createBroadcastSchema), broadcastsController.createBroadcast);

export default router;
