import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Eye, EyeOff, Search } from 'lucide-react'
import { formatPhoneMask } from '../lib/formatters'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string
  helperText?: string
  error?: string
  surface?: 'card' | 'app'
  kind?: 'text' | 'password' | 'phone' | 'search' | 'number'
  suffix?: string
  leftIcon?: ReactNode
  rightSlot?: ReactNode
  containerClassName?: string
}

/**
 * Text input mapped to Figma `Champ de saisie` (3:1737) & `Saisie manuelle` (5:37143).
 */
export function Input({
  id,
  label,
  helperText,
  error,
  surface = 'card',
  kind = 'text',
  suffix,
  leftIcon,
  rightSlot,
  disabled = false,
  type,
  value,
  onChange,
  className = '',
  containerClassName = '',
  ...props
}: InputProps): React.JSX.Element {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const [showPassword, setShowPassword] = useState(false)

  const isPassword = kind === 'password' || type === 'password'
  const isSearch = kind === 'search'
  const isPhone = kind === 'phone'

  const resolvedType = isPassword
    ? showPassword
      ? 'text'
      : 'password'
    : kind === 'number'
      ? 'number'
      : (type ?? 'text')

  const baseRadius = surface === 'app' ? 'rounded-[8px]' : 'rounded-[12px]'
  const stateClasses = disabled
    ? 'border border-border bg-app text-muted cursor-not-allowed'
    : error
      ? 'border border-danger bg-card text-red-text focus-within:border-2 focus-within:border-danger'
      : surface === 'app'
        ? 'border border-border bg-app text-ink focus-within:border-2 focus-within:border-deep focus-within:bg-card'
        : 'border border-border bg-card text-ink focus-within:border-2 focus-within:border-deep'

  const handleChange: InputHTMLAttributes<HTMLInputElement>['onChange'] = (e) => {
    if (isPhone && onChange) {
      const masked = formatPhoneMask(e.target.value)
      e.target.value = masked
    }
    onChange?.(e)
  }

  return (
    <div className={['flex flex-col gap-1.5', containerClassName].filter(Boolean).join(' ')}>
      {label && (
        <label htmlFor={inputId} className="text-[15px] font-semibold leading-[22px] text-ink">
          {label}
        </label>
      )}
      <div
        className={[
          'flex h-[44px] items-center gap-2 px-3 transition-colors',
          baseRadius,
          stateClasses
        ].join(' ')}
      >
        {leftIcon && <span className="shrink-0 text-muted">{leftIcon}</span>}
        <input
          id={inputId}
          type={resolvedType}
          disabled={disabled}
          value={value}
          onChange={handleChange}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={
            error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined
          }
          inputMode={isPhone ? 'tel' : props.inputMode}
          className={[
            'min-w-0 flex-1 bg-transparent text-[15px] font-medium leading-[22px] outline-none placeholder:font-normal placeholder:text-muted disabled:cursor-not-allowed disabled:text-muted',
            error ? 'text-red-text' : 'text-ink',
            className
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        {suffix && (
          <span className="shrink-0 text-[13px] font-semibold leading-[18px] text-muted">
            {suffix}
          </span>
        )}
        {isSearch && !rightSlot && (
          <Search className="size-5 shrink-0 text-muted" aria-hidden="true" />
        )}
        {isPassword && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            aria-pressed={showPassword}
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-muted transition hover:bg-app hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
          </button>
        )}
        {rightSlot}
      </div>
      {error && (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="text-[13px] font-medium leading-[18px] text-red-text"
        >
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={`${inputId}-helper`} className="text-[13px] font-normal leading-[18px] text-muted">
          {helperText}
        </p>
      )}
    </div>
  )
}
