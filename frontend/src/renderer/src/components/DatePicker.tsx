import { useId } from 'react'
import { Calendar, Clock } from 'lucide-react'

export interface DatePickerProps {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  error?: string
  helperText?: string
  disabled?: boolean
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
  className = ''
}: DatePickerProps): React.JSX.Element {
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
          onChange={(e) => onChange(formatDateMask(e.target.value))}
          placeholder={placeholder}
          aria-invalid={Boolean(error) || undefined}
          className="min-w-0 flex-1 bg-transparent text-[15px] font-medium leading-[22px] outline-none placeholder:text-muted disabled:cursor-not-allowed"
        />
        <Calendar className="size-5 shrink-0 text-muted" aria-hidden="true" />
      </div>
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
