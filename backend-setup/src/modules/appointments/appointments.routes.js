import { Router } from 'express';
import { authenticate, patientOnly } from '../../middlewares/auth.middleware.js';
import { requireRole, allStaff } from '../../middlewares/rbac.middleware.js';
import { validate, validateQuery } from '../../middlewares/validate.middleware.js';
import {
  staffBookingSchema,
  newPatientBookingSchema,
  updateStatusSchema,
  appointmentsQuerySchema,
} from './appointments.validation.js';
import * as appointmentsController from './appointments.controller.js';

const router = Router();

// GET / — List appointments by date (all staff)
router.get(
  '/',
  authenticate,
  allStaff,
  validateQuery(appointmentsQuerySchema),
  appointmentsController.getAppointmentsByDate,
);

// GET /quota-status — New vs existing patient quota (all staff)
router.get(
  '/quota-status',
  authenticate,
  allStaff,
  validateQuery(appointmentsQuerySchema),
  appointmentsController.getQuotaStatus,
);

// POST /staff — Staff books an appointment for existing patient
router.post(
  '/staff',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'),
  validate(staffBookingSchema),
  appointmentsController.createStaffBooking,
);

// POST /new-patient — Public new patient self-booking
router.post(
  '/new-patient',
  validate(newPatientBookingSchema),
  appointmentsController.createNewPatientBooking,
);

// GET /my — Patient views their own appointments
router.get(
  '/my',
  authenticate,
  patientOnly,
  appointmentsController.getMyAppointments,
);

// PATCH /:id/confirm — Patient confirms their appointment
router.patch(
  '/:id/confirm',
  authenticate,
  patientOnly,
  appointmentsController.confirmAppointment,
);

// PATCH /:id/absence — Patient reports they cannot attend (sets CANCELLED)
router.patch(
  '/:id/absence',
  authenticate,
  patientOnly,
  appointmentsController.reportAbsence,
);

// PATCH /:id/status — Staff updates appointment status
router.patch(
  '/:id/status',
  authenticate,
  allStaff,
  validate(updateStatusSchema),
  appointmentsController.updateAppointmentStatus,
);

export default router;
