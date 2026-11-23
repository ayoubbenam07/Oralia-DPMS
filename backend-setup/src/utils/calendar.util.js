import prisma from '../config/db.js';

/**
 * Calendar & Working-Hours Validator
 * 
 * Enforces:
 * - No appointments on Fridays (day 5) or Sundays (day 0) — weekly holidays
 * - No appointments during the dentist's 4 weeks of annual leave
 * - No double-booking when exact time slots are assigned
 */

/**
 * Checks if a date falls on a Friday (5) or Sunday (0).
 * @param {Date} date
 * @returns {boolean}
 */
export function isWeeklyHoliday(date) {
  const day = date.getDay();
  return day === 0 || day === 5; // Sunday = 0, Friday = 5
}

/**
 * Checks if a date falls within any of the dentist's annual holiday periods.
 * Queries ClinicBroadcast records of type "HOLIDAY_ANNOUNCEMENT".
 * @param {Date} date
 * @returns {Promise<{ isHoliday: boolean, holidayTitle?: string }>}
 */
export async function isAnnualHoliday(date) {
  const holidays = await prisma.clinicBroadcast.findMany({
    where: {
      type: 'HOLIDAY_ANNOUNCEMENT',
      holidayStartDate: { not: null },
      holidayEndDate: { not: null },
    },
    select: {
      title: true,
      holidayStartDate: true,
      holidayEndDate: true,
    },
  });

  for (const holiday of holidays) {
    const start = new Date(holiday.holidayStartDate);
    const end = new Date(holiday.holidayEndDate);
    // Normalize to date-only comparison
    const checkDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const startDate = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const endDate = new Date(end.getFullYear(), end.getMonth(), end.getDate());

    if (checkDate >= startDate && checkDate <= endDate) {
      return { isHoliday: true, holidayTitle: holiday.title };
    }
  }

  return { isHoliday: false };
}

/**
 * Checks if a specific time slot is already booked on a given date.
 * Enforces the "No Double-Booking" rule.
 * @param {Date} appointmentDate
 * @param {Date} exactSlotTime
 * @param {string} [excludeAppointmentId] - Optional appointment ID to exclude (for updates)
 * @returns {Promise<boolean>}
 */
export async function isSlotTaken(appointmentDate, exactSlotTime, excludeAppointmentId = null) {
  if (!exactSlotTime) return false;

  const where = {
    appointmentDate,
    exactSlotTime,
    status: { notIn: ['CANCELLED', 'NO_SHOW'] },
  };

  if (excludeAppointmentId) {
    where.id = { not: excludeAppointmentId };
  }

  const existing = await prisma.appointment.findFirst({ where });
  return !!existing;
}

/**
 * Validates an appointment date against all calendar rules.
 * @param {Date} date - The proposed appointment date
 * @param {Date} [exactSlotTime] - Optional exact time slot
 * @param {string} [excludeAppointmentId] - Optional appointment ID to exclude
 * @returns {Promise<{ valid: boolean, reason?: string }>}
 */
export async function validateAppointmentDate(date, exactSlotTime = null, excludeAppointmentId = null) {
  // Rule 1: No Fridays or Sundays
  if (isWeeklyHoliday(date)) {
    const dayName = date.getDay() === 5 ? 'Friday' : 'Sunday';
    return { valid: false, reason: `Cannot book on ${dayName} (weekly holiday)` };
  }

  // Rule 2: No annual holidays
  const holiday = await isAnnualHoliday(date);
  if (holiday.isHoliday) {
    return { valid: false, reason: `Cannot book during holiday: ${holiday.holidayTitle}` };
  }

  // Rule 3: No double-booking
  if (exactSlotTime) {
    const taken = await isSlotTaken(date, exactSlotTime, excludeAppointmentId);
    if (taken) {
      return { valid: false, reason: 'This time slot is already booked (no double-booking allowed)' };
    }
  }

  return { valid: true };
}

