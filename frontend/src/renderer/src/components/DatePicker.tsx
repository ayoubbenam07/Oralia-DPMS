import { useEffect, useId, useRef, useState } from 'react'
import { Calendar, ChevronLeft, ChevronRight, Clock } from 'lucide-react'
import {
  ALGERIAN_WEEK_SHORT_DAYS,
  formatIsoToManual,
  formatMonthYearFr,
  getMonthCalendarGrid,
  parseIsoParts,
  parseManualDateToIso
} from '../features/appointments/calendarUtils'

export interface DatePickerProps {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  error?: string
  helperText?: string
  disabled?: boolean
  /**
   * Optional calendar picker popover triggered by the calendar button.
   * Never auto-suggests or pre-fills a date on mount (rule §7.3).
   */
  allowCalendarPicker?: boolean
  disabledIsoDates?: string[]
  initialCalendarMonthIso?: string
  className?: string
}

/**
 * Formats manual numeric entry as JJ/MM/AAAA without ever pre-filling or suggesting dates.
 */
function formatDateMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

/**
 * Manual date entry field matching Figma `Saisie manuelle · Date` (5:37143).
 * Never auto-suggests or pre-fills a date (rule §7.3).
 */
export function DatePicker({
  id,
  label,
  value,
  onChange,
  placeholder = 'JJ/MM/AAAA',
  error,
  helperText,
  disabled = false,
  allowCalendarPicker = false,
  disabledIsoDates = [],
  initialCalendarMonthIso = '2026-11-25',
  className = ''
}: DatePickerProps): React.JSX.Element {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)

  const parsedValueIso = parseManualDateToIso(value)
  const anchorParts =
    parseIsoParts(parsedValueIso ?? initialCalendarMonthIso) ??
    ({ year: 2026, month: 11, day: 25 } as const)

  const [viewMonth, setViewMonth] = useState<{ year: number; monthZero: number }>({
    year: anchorParts.year,
    monthZero: anchorParts.month - 1
  })

  useEffect(() => {
    if (!pickerOpen) return
    const handleOutside = (e: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPickerOpen(false)
      }
    }
    const handleEscape = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setPickerOpen(false)
    }
    window.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEscape)
    return () => {
      window.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [pickerOpen])

  const stateClasses = disabled
    ? 'border border-border bg-app text-muted cursor-not-allowed'
    : error
      ? 'border border-danger bg-card text-red-text focus-within:border-2 focus-within:border-danger'
      : 'border border-border bg-app text-ink focus-within:border-2 focus-within:border-deep focus-within:bg-card'

  const gridCells = pickerOpen ? getMonthCalendarGrid(viewMonth.year, viewMonth.monthZero) : []
  const disabledSet = new Set(disabledIsoDates)

  const stepMonth = (delta: number): void => {
    const next = new Date(Date.UTC(viewMonth.year, viewMonth.monthZero + delta, 1))
    setViewMonth({ year: next.getUTCFullYear(), monthZero: next.getUTCMonth() })
  }

  return (
    <div
      ref={containerRef}
      className={['relative flex flex-col gap-1.5', className].filter(Boolean).join(' ')}
    >
      {label && (
        <label htmlFor={fieldId} className="text-[15px] font-semibold leading-[22px] text-ink">
          {label}
        </label>
      )}
      <div
        className={[
          'flex h-[44px] items-center justify-between gap-2 rounded-[8px] px-3',
          stateClasses
        ].join(' ')}
      >
        <input
          id={fieldId}
          type="text"
          inputMode="numeric"
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(formatDateMask(e.target.value))}
          placeholder={placeholder}
          aria-invalid={Boolean(error) || undefined}
          className="min-w-0 flex-1 bg-transparent text-[15px] font-medium leading-[22px] outline-none placeholder:text-muted disabled:cursor-not-allowed"
        />
        {allowCalendarPicker ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setPickerOpen((prev) => !prev)}
            aria-label="Ouvrir le calendrier"
            aria-expanded={pickerOpen}
            className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-muted transition hover:bg-card hover:text-deep disabled:cursor-not-allowed"
          >
            <Calendar className="size-5" aria-hidden="true" />
          </button>
        ) : (
          <Calendar className="size-5 shrink-0 text-muted" aria-hidden="true" />
        )}
      </div>

      {allowCalendarPicker && pickerOpen && !disabled && (
        <div
          role="dialog"
          aria-label="Sélectionner une date"
          className="absolute top-full right-0 z-50 mt-2 w-[288px] rounded-[16px] border border-border bg-card p-3.5 shadow-card"
        >
          <div className="flex items-center justify-between pb-2">
            <span className="text-[14px] font-bold text-ink">
              {formatMonthYearFr(viewMonth.year, viewMonth.monthZero)}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => stepMonth(-1)}
                aria-label="Mois précédent"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-muted hover:bg-app hover:text-ink"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => stepMonth(1)}
                aria-label="Mois suivant"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-muted hover:bg-app hover:text-ink"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted">
            {ALGERIAN_WEEK_SHORT_DAYS.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1 text-center text-[13px]">
            {gridCells.map((cell, idx) => {
              if (!cell.iso || cell.dayNumber === null) {
                return <div key={`empty-${idx}`} className="h-8" />
              }
              const isSelected = parsedValueIso === cell.iso
              const isBlocked = cell.isClosed || disabledSet.has(cell.iso)
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={isBlocked}
                  onClick={() => {
                    onChange(formatIsoToManual(cell.iso!))
                    setPickerOpen(false)
                  }}
                  className={[
                    'flex h-8 w-full items-center justify-center rounded-[8px] font-medium tabular-nums transition',
                    isBlocked
                      ? 'cursor-not-allowed bg-app text-muted/60'
                      : isSelected
                        ? 'cursor-pointer bg-mint font-bold text-deep'
                        : 'cursor-pointer text-ink hover:bg-tint hover:text-deep'
                  ].join(' ')}
                >
                  {cell.dayNumber}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-[13px] font-medium leading-[18px] text-red-text">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p className="text-[13px] font-normal leading-[18px] text-muted">{helperText}</p>
      )}
    </div>
  )
}

export interface TimePickerProps {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  error?: string
  disabled?: boolean
  className?: string
}

function formatTimeMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}:${digits.slice(2)}`
}

/**
 * Manual time entry field matching Figma `Saisie manuelle · Heure` (5:37143).
 */
export function TimePicker({
  id,
  label,
  value,
  onChange,
  placeholder = 'HH:MM',
  error,
  disabled = false,
  className = ''
}: TimePickerProps): React.JSX.Element {
  const generatedId = useId()
  const fieldId = id ?? generatedId

  const stateClasses = disabled
    ? 'border border-border bg-app text-muted cursor-not-allowed'
    : error
      ? 'border border-danger bg-card text-red-text focus-within:border-2 focus-within:border-danger'
      : 'border border-border bg-app text-ink focus-within:border-2 focus-within:border-deep focus-within:bg-card'

  return (
    <div className={['flex flex-col gap-1.5', className].filter(Boolean).join(' ')}>
      {label && (
        <label htmlFor={fieldId} className="text-[15px] font-semibold leading-[22px] text-ink">
          {label}
        </label>
      )}
      <div
        className={[
          'flex h-[44px] items-center justify-between gap-2 rounded-[8px] px-3',
          stateClasses
        ].join(' ')}
      >
        <input
          id={fieldId}
          type="text"
          inputMode="numeric"
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(formatTimeMask(e.target.value))}
          placeholder={placeholder}
          aria-invalid={Boolean(error) || undefined}
          className="min-w-0 flex-1 bg-transparent text-[15px] font-medium leading-[22px] outline-none placeholder:text-muted disabled:cursor-not-allowed"
        />
        <Clock className="size-5 shrink-0 text-muted" aria-hidden="true" />
      </div>
      {error && (
        <p role="alert" className="text-[13px] font-medium leading-[18px] text-red-text">
          {error}
        </p>
      )}
    </div>
  )
}
