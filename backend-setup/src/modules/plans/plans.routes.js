import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery, uuidParam } from '../../middlewares/validate.middleware.js';
import * as controller from './plans.controller.js';
import { careSheetSchema, createEstimateSchema, estimateTransitionSchema, estimateVersionSchema, estimatesQuery } from './plans.validation.js';

const router = Router();
const planTeam = ['DENTIST', 'INFORMATICIENNE'];
const careSheetsQuery = z.object({ patientId: z.string().uuid().optional() });

router.get('/estimates', authenticate, requireRole(...planTeam), validateQuery(estimatesQuery), controller.getEstimates);
router.get('/acts', authenticate, requireRole(...planTeam), controller.getClinicActs);
router.post('/estimates', authenticate, requireRole(...planTeam), validate(createEstimateSchema), controller.createEstimate);
router.patch('/estimates/:id/status', authenticate, requireRole(...planTeam), uuidParam('id'), validate(estimateTransitionSchema), controller.transitionEstimate);
router.post('/estimates/:id/versions', authenticate, requireRole(...planTeam), uuidParam('id'), validate(estimateVersionSchema), controller.reviseEstimate);
router.get('/care-sheets', authenticate, requireRole(...planTeam), validateQuery(careSheetsQuery), controller.getCareSheets);
router.post('/care-sheets', authenticate, requireRole(...planTeam), validate(careSheetSchema), controller.createCareSheet);
export default router;
