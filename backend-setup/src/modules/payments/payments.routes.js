import { Router } from 'express';
import * as paymentsController from './payments.controller.js';
import { createPaymentSchema, paymentTotalsQuery } from './payments.validation.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery } from '../../middlewares/validate.middleware.js';

const router = Router();

// POST /payments — RECEPTIONIST, DENTIST, INFORMATICIENNE
router.post(
  '/',
  authenticate,
  requireRole('RECEPTIONIST', 'DENTIST', 'INFORMATICIENNE'),
  validate(createPaymentSchema),
  paymentsController.createPayment
);

// GET /payments/patient/:patientId — RECEPTIONIST, DENTIST, INFORMATICIENNE
router.get(
  '/patient/:patientId',
  authenticate,
  requireRole('RECEPTIONIST', 'DENTIST', 'INFORMATICIENNE'),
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

