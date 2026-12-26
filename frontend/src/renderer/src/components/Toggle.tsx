import { useId } from 'react'

export interface ToggleProps {
  id?: string
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  description?: string
  disabled?: boolean
  className?: string
}

/**
 * Switch control mapped to Figma `Interrupteur` (5:37122).
 */
export function Toggle({
  id,
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = ''
}: ToggleProps): React.JSX.Element {
  const generatedId = useId()
  const switchId = id ?? generatedId

  return (
    <div
      className={[
        'inline-flex min-h-[40px] items-center gap-2.5 rounded-[12px] px-3 py-2',
        disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => {
          if (!disabled) onChange(!checked)
        }}
        className={[
          'inline-flex h-[24px] w-[44px] shrink-0 items-center rounded-full px-[4px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep',
          disabled
            ? 'cursor-not-allowed bg-app border border-border'
            : checked
              ? 'cursor-pointer justify-end bg-action'
              : 'cursor-pointer justify-start bg-border'
        ].join(' ')}
      >
        <span
          aria-hidden="true"
          className={[
            'size-[16px] rounded-full bg-card transition-transform',
            disabled ? 'opacity-80' : 'shadow-xs'
          ].join(' ')}
        />
      </button>
      {(label || description) && (
        <label
          htmlFor={switchId}
          className={[
            'flex flex-col select-none',
            disabled ? 'cursor-not-allowed' : 'cursor-pointer'
          ].join(' ')}
        >
          {label && (
            <span
              className={[
                'text-[15px] font-semibold leading-[22px]',
                disabled ? 'text-muted' : checked ? 'text-deep' : 'text-muted'
              ].join(' ')}
            >
              {label}
            </span>
          )}
          {description && (
            <span className="text-[13px] font-normal leading-[18px] text-muted">{description}</span>
          )}
        </label>
      )}
    </div>
  )
}
