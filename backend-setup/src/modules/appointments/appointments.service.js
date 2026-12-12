import prisma from '../../config/db.js';
import { validateAppointmentDate } from '../../utils/calendar.util.js';

/**
 * Parse a date string (YYYY-MM-DD) or default to today.
 * Returns a Date object normalized to midnight.
 */
function parseDate(dateStr) {
  if (dateStr) {
    const d = new Date(dateStr);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Get appointments for a given date, split by shift.
 */
export async function getAppointmentsByDate(dateStr) {
  const date = parseDate(dateStr);
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);

  const appointments = await prisma.appointment.findMany({
    where: {
      appointmentDate: {
        gte: date,
        lt: nextDay,
      },
    },
    include: {
      patient: {
        select: { surname: true, firstName: true, telephone: true },
      },
    },
    orderBy: { appointmentDate: 'asc' },
  });

  const morning = appointments.filter((a) => a.shift === 'MORNING_4H');
  const afternoon = appointments.filter((a) => a.shift === 'AFTERNOON_3H');

  return {
    date: date.toISOString().split('T')[0],
    morning,
    afternoon,
    totalCount: appointments.length,
  };
}

/**
 * Get quota status for new vs existing patient appointments on a date.
 */
export async function getQuotaStatus(dateStr) {
  const date = parseDate(dateStr);
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);

  const appointments = await prisma.appointment.findMany({
    where: {
      appointmentDate: {
        gte: date,
        lt: nextDay,
      },
      status: { not: 'CANCELLED' },
    },
    select: { isNewPatientSlot: true },
  });

  const total = appointments.length;
  const newPatients = appointments.filter((a) => a.isNewPatientSlot).length;
  const existingPatients = total - newPatients;
  const newPatientPercentage = total > 0 ? Math.round((newPatients / total) * 100) : 0;

  return {
    date: date.toISOString().split('T')[0],
    newPatients,
    existingPatients,
    total,
    newPatientPercentage,
    target: 40,
  };
}

/**
 * Create an appointment as staff (for existing patient).
 */
export async function createStaffBooking(data) {
  const { patientId, treatmentPlanId, appointmentDate, shift, exactSlotTime, isNewPatientSlot, progressNote } = data;

  // Validate the appointment date against calendar rules
  const validation = await validateAppointmentDate(appointmentDate, exactSlotTime || null);
  if (!validation.valid) {
    const error = new Error(validation.reason);
    error.statusCode = 400;
    throw error;
  }

  const appointment = await prisma.appointment.create({
    data: {
      patientId,
      treatmentPlanId: treatmentPlanId || null,
      appointmentDate,
      shift,
      exactSlotTime: exactSlotTime || null,
      isNewPatientSlot: isNewPatientSlot || false,
      progressNote: progressNote || null,
    },
    include: {
      patient: {
        select: { surname: true, firstName: true, telephone: true },
      },
    },
  });

  return appointment;
}

/**
 * Create an appointment for a new (walk-in/call-in) patient.
 * Finds or creates the patient by telephone number.
 */
export async function createNewPatientBooking(data) {
  const { surname, firstName, telephone, appointmentDate, shift } = data;

  // Find or create patient by telephone
  let patient = await prisma.patient.findFirst({
    where: { telephone },
  });

  if (!patient) {
    patient = await prisma.patient.create({
      data: { surname, firstName, telephone, isNewPatient: true },
    });
  }

  // Validate the appointment date against calendar rules
  const validation = await validateAppointmentDate(appointmentDate);
  if (!validation.valid) {
    const error = new Error(validation.reason);
    error.statusCode = 400;
    throw error;
  }

  const appointment = await prisma.appointment.create({
    data: {
      patientId: patient.id,
      appointmentDate,
      shift,
      isNewPatientSlot: true,
    },
    include: {
      patient: {
        select: { surname: true, firstName: true, telephone: true },
      },
    },
  });

  return appointment;
}

/**
 * Get a patient's own appointments.
 */
export async function getMyAppointments(patientId) {
  const appointments = await prisma.appointment.findMany({
    where: { patientId },
    orderBy: { appointmentDate: 'desc' },
    include: {
      treatmentPlan: {
        select: { id: true, workCategory: true, startDate: true, isCompleted: true },
      },
    },
  });

  return appointments;
}

/**
 * Patient confirms their own appointment.
 */
export async function confirmAppointment(appointmentId, patientId) {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
  });

  if (!appointment) {
    const error = new Error('Appointment not found');
    error.statusCode = 404;
    throw error;
  }

  if (appointment.patientId !== patientId) {
    const error = new Error('This appointment does not belong to you');
    error.statusCode = 403;
    throw error;
  }

  const updated = await prisma.appointment.update({
    where: { id: appointmentId },
    data: { status: 'PATIENT_CONFIRMED' },
  });

  return updated;
}

/**
 * Update appointment status (staff action).
 */
export async function updateAppointmentStatus(appointmentId, status) {
  const appointment = await prisma.appointment.update({
    where: { id: appointmentId },
    data: { status },
  });

  return appointment;
}

/**
 * Patient reports that they cannot attend their own appointment.
 * Uses the existing CANCELLED status ("Cancelled or postponed") so no DB migration is needed.
 */
export async function reportAbsence(appointmentId, patientId) {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
  });

  if (!appointment) {
    const error = new Error('Appointment not found');
    error.statusCode = 404;
    throw error;
  }

  if (appointment.patientId !== patientId) {
    const error = new Error('This appointment does not belong to you');
    error.statusCode = 403;
    throw error;
  }

  if (!['BOOKED', 'PATIENT_CONFIRMED'].includes(appointment.status)) {
    const error = new Error('This appointment can no longer be cancelled');
    error.statusCode = 400;
    throw error;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (new Date(appointment.appointmentDate) < today) {
    const error = new Error('This appointment is in the past');
    error.statusCode = 400;
    throw error;
  }

  return prisma.appointment.update({
    where: { id: appointmentId },
    data: { status: 'CANCELLED' },
  });
}
