import { Router } from 'express';
import * as controller from './cashflow.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery } from '../../middlewares/validate.middleware.js';
import { cashCountSchema, closeCashSchema, expenseSchema, expensesQuerySchema } from './cashflow.validation.js';

const router = Router();
router.post('/count', authenticate, requireRole('RECEPTIONIST'), validate(cashCountSchema), controller.submitCashCount);
router.get('/close', authenticate, requireRole('DENTIST'), validateQuery(closeCashSchema), controller.getCashClose);
router.post('/close', authenticate, requireRole('DENTIST'), validate(closeCashSchema), controller.closeCash);
router.get('/expenses', authenticate, requireRole('DENTIST'), validateQuery(expensesQuerySchema), controller.getExpenses);
router.post('/expenses', authenticate, requireRole('DENTIST'), validate(expenseSchema), controller.addExpense);
router.delete('/expenses/:id', authenticate, requireRole('DENTIST'), controller.voidExpense);
router.get('/profitability', authenticate, requireRole('DENTIST'), validateQuery(expensesQuerySchema), controller.getProfitability);
router.get('/acts', authenticate, requireRole('DENTIST'), controller.getClinicActs);
export default router;
