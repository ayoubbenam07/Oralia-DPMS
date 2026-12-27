import { Router } from 'express';
import * as paymentsController from './payments.controller.js';
import { createPaymentSchema, paymentTotalsQuery, cancellationRequestSchema, cancellationReviewSchema, receiptArchiveQuery } from './payments.validation.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery } from '../../middlewares/validate.middleware.js';

const router = Router();

// POST /payments — RECEPTIONIST, DENTIST
router.post(
  '/',
  authenticate,
  requireRole('RECEPTIONIST', 'DENTIST'),
  validate(createPaymentSchema),
  paymentsController.createPayment
);

router.get('/:paymentId/receipt', authenticate, requireRole('RECEPTIONIST', 'DENTIST'), paymentsController.getReceipt);
router.post('/:paymentId/cancellation-requests', authenticate, requireRole('RECEPTIONIST'), validate(cancellationRequestSchema), paymentsController.requestCancellation);
router.get('/cancellation-requests', authenticate, requireRole('DENTIST'), paymentsController.getCancellationRequests);
router.patch('/cancellation-requests/:requestId', authenticate, requireRole('DENTIST'), validate(cancellationReviewSchema), paymentsController.reviewCancellation);
router.get('/vault', authenticate, requireRole('DENTIST'), paymentsController.getFinancialVault);
router.get('/receivables', authenticate, requireRole('DENTIST'), paymentsController.getReceivables);
router.get('/receipts', authenticate, requireRole('DENTIST'), validateQuery(receiptArchiveQuery), paymentsController.getReceiptArchive);

// GET /payments/patient/:patientId — RECEPTIONIST, DENTIST, INFORMATICIENNE
router.get(
  '/patient/:patientId',
  authenticate,
  requireRole('RECEPTIONIST', 'DENTIST'),
  paymentsController.getPatientPayments
);

// GET /payments/totals — DENTIST ONLY (Strict C1 RBAC)
router.get(
  '/totals',
  authenticate,
  requireRole('DENTIST'),
  validateQuery(paymentTotalsQuery),
  paymentsController.getPaymentTotals
);

export default router;

