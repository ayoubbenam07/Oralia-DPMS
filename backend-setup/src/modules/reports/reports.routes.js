import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireFinancialTotalsAccess } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery } from '../../middlewares/validate.middleware.js';
import * as controller from './reports.controller.js';
import { builderSchema, reportKeySchema, reportQuery } from './reports.validation.js';

const router = Router();
router.get('/:reportKey', authenticate, requireFinancialTotalsAccess, validateQuery(reportQuery), (req, res, next) => {
  const parsed = reportKeySchema.safeParse(req.params.reportKey);
  if (!parsed.success) return res.status(404).json({ error: 'Unknown report' });
  return controller.getReport(req, res, next);
});
router.post('/builder', authenticate, requireFinancialTotalsAccess, validate(builderSchema), controller.runBuilder);
export default router;
