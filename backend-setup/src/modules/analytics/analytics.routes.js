import { Router } from 'express';
import * as analyticsController from './analytics.controller.js';
import { analyticsQuerySchema } from './analytics.validation.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { allStaff } from '../../middlewares/rbac.middleware.js';
import { validateQuery } from '../../middlewares/validate.middleware.js';

const router = Router();

// GET /analytics/daily-summary — ALL STAFF (financials restricted to DENTIST inside service)
router.get(
  '/daily-summary',
  authenticate,
  allStaff,
  validateQuery(analyticsQuerySchema),
  analyticsController.getDailySummary
);

export default router;

