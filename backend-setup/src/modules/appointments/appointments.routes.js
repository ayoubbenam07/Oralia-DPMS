import { Router } from 'express';
import { authenticate, patientOnly } from '../../middlewares/auth.middleware.js';
import { requireRole, allStaff } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery, uuidParam } from '../../middlewares/validate.middleware.js';
import { publicBookingRateLimiter } from '../../middlewares/rateLimit.middleware.js';
import {
  staffBookingSchema,
  newPatientBookingSchema,
  updateStatusSchema,
  appointmentsQuerySchema,
} from './appointments.validation.js';
import * as appointmentsController from './appointments.controller.js';

const router = Router();

router.get('/', authenticate, allStaff, validateQuery(appointmentsQuerySchema), appointmentsController.getAppointmentsByDate);
router.get('/quota-status', authenticate, allStaff, validateQuery(appointmentsQuerySchema), appointmentsController.getQuotaStatus);
router.post('/staff', authenticate, requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'), validate(staffBookingSchema), appointmentsController.createStaffBooking);
router.post('/new-patient', publicBookingRateLimiter, validate(newPatientBookingSchema), appointmentsController.createNewPatientBooking);

router.get('/my', authenticate, patientOnly, appointmentsController.getMyAppointments);
router.patch('/:id/confirm', authenticate, patientOnly, uuidParam('id'), appointmentsController.confirmAppointment);
router.patch('/:id/absence', authenticate, patientOnly, uuidParam('id'), appointmentsController.reportAbsence);

// Only DENTIST, INFORMATICIENNE, RECEPTIONIST may mutate appointment status (ASSISTANT is read-only)
router.patch(
  '/:id/status',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'),
  uuidParam('id'),
  validate(updateStatusSchema),
  appointmentsController.updateAppointmentStatus
);

export default router;
