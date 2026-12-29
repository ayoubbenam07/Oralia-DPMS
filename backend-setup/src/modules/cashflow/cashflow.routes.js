import { Router } from 'express';
import * as controller from './cashflow.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole, requireFinancialTotalsAccess } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery, uuidParam } from '../../middlewares/validate.middleware.js';
import { cashCountSchema, closeCashSchema, expenseSchema, expensesQuerySchema } from './cashflow.validation.js';

const router = Router();
router.post('/count', authenticate, requireRole('RECEPTIONIST'), validate(cashCountSchema), controller.submitCashCount);
router.get('/close', authenticate, requireFinancialTotalsAccess, validateQuery(closeCashSchema), controller.getCashClose);
router.post('/close', authenticate, requireFinancialTotalsAccess, validate(closeCashSchema), controller.closeCash);
router.get('/expenses', authenticate, requireFinancialTotalsAccess, validateQuery(expensesQuerySchema), controller.getExpenses);
router.post('/expenses', authenticate, requireFinancialTotalsAccess, validate(expenseSchema), controller.addExpense);
router.delete('/expenses/:id', authenticate, requireFinancialTotalsAccess, uuidParam('id'), controller.voidExpense);
router.get('/profitability', authenticate, requireFinancialTotalsAccess, validateQuery(expensesQuerySchema), controller.getProfitability);
router.get('/acts', authenticate, requireFinancialTotalsAccess, controller.getClinicActs);
export default router;
