import prisma from '../config/db.js';

/**
 * Calendar & Clinic Closure Validator
 *
 * Enforces:
 * - Weekly & one-off closure rules from `clinic_closure` (defaults: Friday=5, Sunday=0)
 * - Agenda-blocking broadcasts (`ClinicBroadcast` where `blocks_agenda = true`)
 * - Non-emergency double-booking rule matching `Appointment_active_slot_unique`
 */

function toDateOnly(value) {
  const d = new Date(value);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function isWeeklyHoliday(date) {
  const day = toDateOnly(date).getUTCDay();
  return day === 0 || day === 5;
}

/**
 * Checks `clinic_closure` rules (weekly & date-range) and `blocks_agenda` broadcasts.
 */
export async function checkClinicClosure(date) {
  const checkDate = toDateOnly(date);
  const dayOfWeek = checkDate.getUTCDay();

  const closures = await prisma.clinicClosure.findMany({
    where: { isActive: true },
    select: {
      closureType: true,
      dayOfWeek: true,
      startDate: true,
      endDate: true,
      reason: true,
    },
  });

  for (const closure of closures) {
    if (closure.closureType === 'WEEKLY_RULE' && closure.dayOfWeek === dayOfWeek) {
      return { closed: true, reason: closure.reason };
    }
    if (
      closure.closureType !== 'WEEKLY_RULE' &&
      closure.startDate &&
      closure.endDate
    ) {
      const start = toDateOnly(closure.startDate);
      const end = toDateOnly(closure.endDate);
      if (checkDate >= start && checkDate <= end) {
        return { closed: true, reason: closure.reason };
      }
    }
  }

  // Fallback weekly guard if weekly closure rows were removed/disabled unexpectedly
  if (closures.length === 0 && isWeeklyHoliday(checkDate)) {
    const dayName = dayOfWeek === 5 ? 'Friday' : 'Sunday';
    return { closed: true, reason: `Cannot book on ${dayName} (weekly holiday)` };
  }

  // Check agenda-blocking broadcasts
  const blockingBroadcasts = await prisma.clinicBroadcast.findMany({
    where: {
      blocksAgenda: true,
      holidayStartDate: { not: null },
      holidayEndDate: { not: null },
    },
    select: {
      title: true,
      holidayStartDate: true,
      holidayEndDate: true,
    },
  });

  for (const b of blockingBroadcasts) {
    const start = toDateOnly(b.holidayStartDate);
    const end = toDateOnly(b.holidayEndDate);
    if (checkDate >= start && checkDate <= end) {
      return { closed: true, reason: `Cannot book during clinic closure: ${b.title}` };
    }
  }

  return { closed: false };
}

/**
 * Checks if a specific non-emergency time slot is already booked on a given date.
 */
export async function isSlotTaken(appointmentDate, exactSlotTime, excludeAppointmentId = null) {
  if (!exactSlotTime) return false;

  const where = {
    appointmentDate: toDateOnly(appointmentDate),
    exactSlotTime,
    status: { not: 'CANCELLED' },
    isEmergency: false,
    isArchived: false,
  };

  if (excludeAppointmentId) {
    where.id = { not: excludeAppointmentId };
  }

  const existing = await prisma.appointment.findFirst({ where });
  return Boolean(existing);
}

/**
 * Validates an appointment date against closures and double-booking rules.
 */
export async function validateAppointmentDate(
  date,
  exactSlotTime = null,
  excludeAppointmentId = null,
  { isEmergency = false } = {}
) {
  const closure = await checkClinicClosure(date);
  if (closure.closed) {
    return { valid: false, reason: closure.reason };
  }

  if (exactSlotTime && !isEmergency) {
    const taken = await isSlotTaken(date, exactSlotTime, excludeAppointmentId);
    if (taken) {
      return { valid: false, reason: 'This time slot is already booked (no double-booking allowed)' };
    }
  }

  return { valid: true };
}
