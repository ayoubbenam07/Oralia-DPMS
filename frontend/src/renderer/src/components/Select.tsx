import { useId, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label?: string
  helperText?: string
  error?: string
  placeholder?: string
  surface?: 'app' | 'card'
  options: SelectOption[]
  containerClassName?: string
}

/**
 * Select / combobox mapped to Figma `Saisie manuelle et recherche · Sélection` (5:37143).
 */
export function Select({
  id,
  label,
  helperText,
  error,
  placeholder,
  surface = 'app',
  options,
  disabled = false,
  className = '',
  containerClassName = '',
  value,
  ...props
}: SelectProps): React.JSX.Element {
  const generatedId = useId()
  const selectId = id ?? generatedId

  const radius = surface === 'app' ? 'rounded-[8px]' : 'rounded-[12px]'
  const stateClasses = disabled
    ? 'border border-border bg-app text-muted cursor-not-allowed'
    : error
      ? 'border border-danger bg-card text-red-text focus-within:border-2 focus-within:border-danger'
      : surface === 'app'
        ? 'border border-border bg-app text-ink focus-within:border-2 focus-within:border-deep focus-within:bg-card'
        : 'border border-border bg-card text-ink focus-within:border-2 focus-within:border-deep'

  return (
    <div className={['flex flex-col gap-1.5', containerClassName].filter(Boolean).join(' ')}>
      {label && (
        <label htmlFor={selectId} className="text-[15px] font-semibold leading-[22px] text-ink">
          {label}
        </label>
      )}
      <div className={['relative flex h-[44px] items-center', radius, stateClasses].join(' ')}>
        <select
          id={selectId}
          disabled={disabled}
          value={value}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={
            error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined
          }
          className={[
            'size-full cursor-pointer appearance-none bg-transparent pr-10 pl-3 text-[15px] font-medium leading-[22px] text-ink outline-none disabled:cursor-not-allowed disabled:text-muted',
            !value && placeholder ? 'text-muted' : 'text-ink',
            className
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 size-5 text-muted"
          aria-hidden="true"
        />
      </div>
      {error && (
        <p
          id={`${selectId}-error`}
          role="alert"
          className="text-[13px] font-medium leading-[18px] text-red-text"
        >
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={`${selectId}-helper`} className="text-[13px] font-normal leading-[18px] text-muted">
          {helperText}
        </p>
      )}
    </div>
  )
}
