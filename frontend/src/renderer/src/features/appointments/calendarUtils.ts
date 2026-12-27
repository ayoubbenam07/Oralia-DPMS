import type { ClinicClosurePeriod } from '../../types/clinic'

export const CLINIC_TODAY_ISO = '2026-11-25'

export const ALGERIAN_WEEK_SHORT_DAYS = ['Sam.', 'Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.']

const FRENCH_WEEKDAYS = [
  'Dimanche',
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi'
]

const FRENCH_MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre'
]

const FRENCH_MONTHS_CAPITALIZED = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre'
]

export function parseIsoParts(iso: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const check = new Date(Date.UTC(year, month - 1, day))
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null
  }
  return { year, month, day }
}

export function formatIsoDate(year: number, monthOneIndexed: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(monthOneIndexed).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function parseManualDateToIso(manual: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(manual.trim())
  if (!match) return null
  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])
  const check = new Date(Date.UTC(year, month - 1, day))
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null
  }
  return formatIsoDate(year, month, day)
}

export function formatIsoToManual(iso: string): string {
  const parts = parseIsoParts(iso)
  if (!parts) return iso
  return `${String(parts.day).padStart(2, '0')}/${String(parts.month).padStart(2, '0')}/${parts.year}`
}

export function getUtcDayOfWeek(iso: string): number {
  const parts = parseIsoParts(iso)
  if (!parts) return 3
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()
}

export function isWeeklyHolidayIso(iso: string): boolean {
  const dow = getUtcDayOfWeek(iso)
  return dow === 0 || dow === 5 // Sunday = 0, Friday = 5
}

export function formatIsoLongFr(iso: string): string {
  const parts = parseIsoParts(iso)
  if (!parts) return iso
  const dow = getUtcDayOfWeek(iso)
  return `${FRENCH_WEEKDAYS[dow]} ${parts.day} ${FRENCH_MONTHS[parts.month - 1]} ${parts.year}`
}

export function formatDayContextSubtitle(iso: string): string {
  const parts = parseIsoParts(iso)
  if (!parts) return ''
  const dow = getUtcDayOfWeek(iso)
  if (dow === 0 || dow === 5) {
    return `${FRENCH_WEEKDAYS[dow]} · Cabinet fermé`
  }
  return `${FRENCH_WEEKDAYS[dow]} au cabinet`
}

export function formatMonthYearFr(year: number, monthZeroIndexed: number): string {
  return `${FRENCH_MONTHS_CAPITALIZED[monthZeroIndexed]} ${year}`
}

export function addDaysIso(iso: string, deltaDays: number): string {
  const parts = parseIsoParts(iso)
  if (!parts) return iso
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + deltaDays))
  return formatIsoDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
}

export function addMonthsIso(iso: string, deltaMonths: number): string {
  const parts = parseIsoParts(iso)
  if (!parts) return iso
  const date = new Date(Date.UTC(parts.year, parts.month - 1 + deltaMonths, parts.day))
  return formatIsoDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
}

export function findClosureForIso(
  iso: string,
  closures: ClinicClosurePeriod[]
): ClinicClosurePeriod | undefined {
  return closures.find((c) => iso >= c.startDateIso && iso <= c.endDateIso)
}

/**
 * Returns the 7-day Saturday..Friday week containing `anchorIso`.
 */
export function getClinicWeekDays(anchorIso: string): Array<{
  iso: string
  shortLabel: string
  dayNumber: number
  isClosed: boolean
}> {
  const dow = getUtcDayOfWeek(anchorIso)
  // Saturday = 6 -> offset 0; Sunday = 0 -> offset 1; ... Friday = 5 -> offset 6
  const offsetFromSaturday = (dow + 1) % 7
  const saturdayIso = addDaysIso(anchorIso, -offsetFromSaturday)

  return Array.from({ length: 7 }, (_, idx) => {
    const iso = addDaysIso(saturdayIso, idx)
    const parts = parseIsoParts(iso)
    return {
      iso,
      shortLabel: ALGERIAN_WEEK_SHORT_DAYS[idx],
      dayNumber: parts?.day ?? 1,
      isClosed: isWeeklyHolidayIso(iso)
    }
  })
}

export function formatWeekRangeFr(anchorIso: string): string {
  const days = getClinicWeekDays(anchorIso)
  const first = parseIsoParts(days[0].iso)
  const last = parseIsoParts(days[6].iso)
  if (!first || !last) return ''

  const firstDayName = FRENCH_WEEKDAYS[getUtcDayOfWeek(days[0].iso)].toLowerCase()
  const lastDayName = FRENCH_WEEKDAYS[getUtcDayOfWeek(days[6].iso)].toLowerCase()

  if (first.month === last.month && first.year === last.year) {
    return `Du ${firstDayName} ${first.day} au ${lastDayName} ${last.day} ${FRENCH_MONTHS[last.month - 1]} ${last.year}`
  }
  return `Du ${firstDayName} ${first.day} ${FRENCH_MONTHS[first.month - 1]} au ${lastDayName} ${last.day} ${FRENCH_MONTHS[last.month - 1]} ${last.year}`
}

/**
 * Builds Saturday..Friday calendar cells for a given year and 0-indexed month.
 */
export function getMonthCalendarGrid(
  year: number,
  monthZeroIndexed: number
): Array<{ iso: string | null; dayNumber: number | null; isClosed: boolean }> {
  const firstDow = new Date(Date.UTC(year, monthZeroIndexed, 1)).getUTCDay()
  const leadingEmpty = (firstDow + 1) % 7 // Saturday = 0 offset
  const daysInMonth = new Date(Date.UTC(year, monthZeroIndexed + 1, 0)).getUTCDate()

  const cells: Array<{ iso: string | null; dayNumber: number | null; isClosed: boolean }> = []
  for (let i = 0; i < leadingEmpty; i++) {
    cells.push({ iso: null, dayNumber: null, isClosed: false })
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = formatIsoDate(year, monthZeroIndexed + 1, day)
    cells.push({
      iso,
      dayNumber: day,
      isClosed: isWeeklyHolidayIso(iso)
    })
  }
  while (cells.length % 7 !== 0) {
    cells.push({ iso: null, dayNumber: null, isClosed: false })
  }
  return cells
}

export function validateManualBookingDate(
  manualDate: string,
  closures: ClinicClosurePeriod[],
  referenceIso: string = CLINIC_TODAY_ISO
): { valid: boolean; iso?: string; error?: string } {
  const iso = parseManualDateToIso(manualDate)
  if (!iso) {
    return { valid: false, error: 'Saisissez une date valide au format JJ/MM/AAAA.' }
  }

  const minIso = addDaysIso(referenceIso, 1)
  const maxIso = addMonthsIso(referenceIso, 1)
  if (iso < minIso || iso > maxIso) {
    return {
      valid: false,
      error: `Le dentiste fixe la date entre 1 jour et 1 mois (${formatIsoToManual(minIso)} – ${formatIsoToManual(maxIso)}).`
    }
  }

  if (isWeeklyHolidayIso(iso)) {
    const dayName = getUtcDayOfWeek(iso) === 5 ? 'vendredi' : 'dimanche'
    return { valid: false, error: `Cabinet fermé le ${dayName} (repos hebdomadaire).` }
  }

  const closure = findClosureForIso(iso, closures)
  if (closure) {
    return {
      valid: false,
      error: `Cabinet fermé (${closure.title} du ${closure.startDisplay} au ${closure.endDisplay}).`
    }
  }

  return { valid: true, iso }
}

export function validateManualTime(manualTime: string): { valid: boolean; error?: string } {
  const match = /^(\d{2}):(\d{2})$/.exec(manualTime.trim())
  if (!match) {
    return { valid: false, error: 'Saisissez une heure valide au format HH:MM.' }
  }
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) {
    return { valid: false, error: 'Heure invalide.' }
  }
  if (hours < 8 || hours >= 17) {
    return { valid: false, error: 'Horaires du cabinet : 08:00 à 16:45.' }
  }
  return { valid: true }
}
