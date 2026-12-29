import prisma from '../../config/db.js';
import { getIO } from '../../config/socket.js';
import { writeAuditLog } from '../../config/dbContext.js';
import { validateAppointmentDate } from '../../utils/calendar.util.js';
import { normalizePhone, httpError } from '../../utils/dental.util.js';

function parseDate(dateStr) {
  if (dateStr) {
    const d = new Date(`${dateStr}T00:00:00.000Z`);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export async function getAppointmentsByDate(dateStr) {
  const date = parseDate(dateStr);
  const nextDay = new Date(date);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);

  const appointments = await prisma.appointment.findMany({
    where: {
      isArchived: false,
      appointmentDate: { gte: date, lt: nextDay },
    },
    include: {
      patient: {
        select: { id: true, fileNumber: true, surname: true, firstName: true, telephone: true },
      },
    },
    orderBy: [{ exactSlotTime: 'asc' }, { createdAt: 'asc' }],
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

export async function getQuotaStatus(dateStr) {
  const date = parseDate(dateStr);
  const nextDay = new Date(date);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);

  const appointments = await prisma.appointment.findMany({
    where: {
      isArchived: false,
      appointmentDate: { gte: date, lt: nextDay },
      status: { not: 'CANCELLED' },
    },
    select: { isNewPatientSlot: true },
  });

  const total = appointments.length;
  const newPatients = appointments.filter((a) => a.isNewPatientSlot).length;
  const existingPatients = total - newPatients;
  const newPatientPercentage = total > 0 ? Math.round((newPatients / total) * 1000) / 10 : 0;

  return {
    date: date.toISOString().split('T')[0],
    newPatients,
    existingPatients,
    total,
    newPatientPercentage,
    target: 40,
    targetReached: newPatientPercentage >= 40,
  };
}

export async function createStaffBooking(data, actor, ipAddress) {
  const {
    patientId,
    treatmentPlanId,
    appointmentDate,
    shift,
    exactSlotTime,
    isEmergency = false,
    isNewPatientSlot,
    progressNote,
    rescheduledFromId,
  } = data;

  const patient = await prisma.patient.findFirst({ where: { id: patientId, isArchived: false } });
  if (!patient) throw httpError('Patient not found', 404);

  if (treatmentPlanId) {
    const plan = await prisma.treatmentPlan.findFirst({
      where: { id: treatmentPlanId, isArchived: false },
    });
    if (!plan || plan.patientId !== patientId) {
      throw httpError('Treatment plan does not belong to specified patient', 400);
    }
  }

  if (rescheduledFromId) {
    const prior = await prisma.appointment.findFirst({
      where: { id: rescheduledFromId, isArchived: false },
    });
    if (!prior || prior.patientId !== patientId) {
      throw httpError('Source appointment to reschedule not found for this patient', 404);
    }
  }

  const validation = await validateAppointmentDate(appointmentDate, exactSlotTime || null, null, {
    isEmergency,
  });
  if (!validation.valid) {
    throw httpError(validation.reason, 400);
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const appointment = await tx.appointment.create({
        data: {
          patientId,
          treatmentPlanId: treatmentPlanId || null,
          appointmentDate,
          shift,
          exactSlotTime: exactSlotTime || null,
          isEmergency,
          isNewPatientSlot: isNewPatientSlot || false,
          progressNote: progressNote || null,
          rescheduledFromId: rescheduledFromId || null,
        },
        include: {
          patient: {
            select: { id: true, fileNumber: true, surname: true, firstName: true, telephone: true },
          },
        },
      });
      await writeAuditLog(tx, {
        actorId: actor.id,
        actorRole: actor.role,
        action: 'APPOINTMENT_CREATED',
        objectType: 'Appointment',
        objectId: appointment.id,
        afterJson: {
          patientId,
          appointmentDate: appointment.appointmentDate,
          shift: appointment.shift,
          isEmergency,
        },
        ipAddress,
      });
      return appointment;
    });
  } catch (err) {
    if (err.code === 'P2002') {
      throw httpError('This time slot is already booked (no double-booking allowed)', 409);
    }
    throw err;
  }
}

export async function createNewPatientBooking(data) {
  const { surname, firstName, telephone, appointmentDate, shift } = data;
  const validation = await validateAppointmentDate(appointmentDate);
  if (!validation.valid) {
    throw httpError(validation.reason, 400);
  }

  const normalized = normalizePhone(telephone);
  const cleanSurname = surname.trim();
  const cleanFirstName = firstName.trim();

  // Match only exact identity + normalized phone; otherwise create a separate patient record (shared phone allowed)
  let patient = await prisma.patient.findFirst({
    where: {
      isArchived: false,
      normalizedPhone: normalized,
      surname: { equals: cleanSurname, mode: 'insensitive' },
      firstName: { equals: cleanFirstName, mode: 'insensitive' },
    },
  });

  if (!patient) {
    const phoneInUse = await prisma.patient.count({
      where: { isArchived: false, normalizedPhone: normalized },
    });
    patient = await prisma.patient.create({
      data: {
        surname: cleanSurname,
        firstName: cleanFirstName,
        telephone: telephone.trim(),
        normalizedPhone: normalized,
        phoneShared: phoneInUse > 0,
        isNewPatient: true,
      },
    });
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
        select: { id: true, fileNumber: true, surname: true, firstName: true, telephone: true },
      },
    },
  });

  const io = getIO();
  io.to('clinic_staff').emit('appointment:new_web_booking', {
    patient: appointment.patient,
    appointment,
  });

  return appointment;
}

export async function getMyAppointments(patientId) {
  return prisma.appointment.findMany({
    where: { patientId, isArchived: false },
    orderBy: { appointmentDate: 'desc' },
    include: {
      treatmentPlan: {
        select: { id: true, workCategory: true, startDate: true, isCompleted: true },
      },
    },
  });
}

export async function confirmAppointment(appointmentId, patientId) {
  const appointment = await prisma.appointment.findFirst({
    where: { id: appointmentId, isArchived: false },
  });
  if (!appointment) throw httpError('Appointment not found', 404);
  if (appointment.patientId !== patientId) throw httpError('This appointment does not belong to you', 403);

  return prisma.appointment.update({
    where: { id: appointmentId },
    data: { status: 'PATIENT_CONFIRMED' },
  });
}

export async function updateAppointmentStatus(appointmentId, status, cancelReason, actor, ipAddress) {
  const existing = await prisma.appointment.findFirst({
    where: { id: appointmentId, isArchived: false },
  });
  if (!existing) throw httpError('Appointment not found', 404);

  if (status === 'CANCELLED' && (!cancelReason || cancelReason.trim().length === 0)) {
    throw httpError('Cancellation reason is required', 400);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.appointment.update({
      where: { id: appointmentId },
      data: {
        status,
        ...(status === 'CANCELLED'
          ? { cancelReason: cancelReason.trim(), cancelledById: actor.id }
          : {}),
      },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'APPOINTMENT_STATUS_UPDATED',
      objectType: 'Appointment',
      objectId: appointmentId,
      beforeJson: { status: existing.status },
      afterJson: { status, cancelReason: updated.cancelReason },
      ipAddress,
    });
    return updated;
  });
}

export async function reportAbsence(appointmentId, patientId) {
  const appointment = await prisma.appointment.findFirst({
    where: { id: appointmentId, isArchived: false },
  });

  if (!appointment) throw httpError('Appointment not found', 404);
  if (appointment.patientId !== patientId) throw httpError('This appointment does not belong to you', 403);
  if (!['BOOKED', 'PATIENT_CONFIRMED'].includes(appointment.status)) {
    throw httpError('This appointment can no longer be cancelled', 400);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (new Date(appointment.appointmentDate) < today) {
    throw httpError('This appointment is in the past', 400);
  }

  return prisma.appointment.update({
    where: { id: appointmentId },
    data: {
      status: 'CANCELLED',
      cancelReason: 'Absence signalée par le patient',
    },
  });
}
