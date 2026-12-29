import { Router } from 'express';
import * as paymentsController from './payments.controller.js';
import {
  createPaymentSchema,
  paymentTotalsQuery,
  cancellationRequestSchema,
  cancellationReviewSchema,
  receiptArchiveQuery,
} from './payments.validation.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole, allStaff, requireFinancialTotalsAccess } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery, uuidParam } from '../../middlewares/validate.middleware.js';

const router = Router();

router.get('/codes', authenticate, allStaff, paymentsController.getPaymentCodes);
router.post('/', authenticate, requireRole('RECEPTIONIST', 'DENTIST'), validate(createPaymentSchema), paymentsController.createPayment);

router.get('/cancellation-requests', authenticate, requireFinancialTotalsAccess, paymentsController.getCancellationRequests);
router.patch('/cancellation-requests/:requestId', authenticate, requireFinancialTotalsAccess, uuidParam('requestId'), validate(cancellationReviewSchema), paymentsController.reviewCancellation);
router.get('/vault', authenticate, requireFinancialTotalsAccess, paymentsController.getFinancialVault);
router.get('/receivables', authenticate, requireFinancialTotalsAccess, paymentsController.getReceivables);
router.get('/receipts', authenticate, requireFinancialTotalsAccess, validateQuery(receiptArchiveQuery), paymentsController.getReceiptArchive);
router.get('/totals', authenticate, requireFinancialTotalsAccess, validateQuery(paymentTotalsQuery), paymentsController.getPaymentTotals);

router.get('/patient/:patientId', authenticate, requireRole('RECEPTIONIST', 'DENTIST'), uuidParam('patientId'), paymentsController.getPatientPayments);
router.get('/:paymentId/receipt', authenticate, requireRole('RECEPTIONIST', 'DENTIST'), uuidParam('paymentId'), paymentsController.getReceipt);
router.post('/:paymentId/cancellation-requests', authenticate, requireRole('RECEPTIONIST'), uuidParam('paymentId'), validate(cancellationRequestSchema), paymentsController.requestCancellation);

export default router;
