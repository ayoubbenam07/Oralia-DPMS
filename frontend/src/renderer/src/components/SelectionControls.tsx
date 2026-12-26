import { useId } from 'react'
import { Check } from 'lucide-react'

export interface CheckboxProps {
  id?: string
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  description?: string
  disabled?: boolean
  className?: string
}

export function Checkbox({
  id,
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = ''
}: CheckboxProps): React.JSX.Element {
  const generatedId = useId()
  const boxId = id ?? generatedId

  return (
    <label
      htmlFor={boxId}
      className={[
        'inline-flex min-h-[40px] items-start gap-2.5 rounded-[10px] py-1.5 select-none',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <input
        id={boxId}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={[
          'mt-0.5 flex size-[20px] shrink-0 items-center justify-center rounded-[6px] border transition-colors',
          checked ? 'border-button bg-button text-card' : 'border-border bg-card text-transparent'
        ].join(' ')}
      >
        <Check className="size-3.5 stroke-[2.5]" />
      </span>
      <span className="flex flex-col">
        <span className="text-[15px] font-medium leading-[22px] text-ink">{label}</span>
        {description && (
          <span className="text-[13px] font-normal leading-[18px] text-muted">{description}</span>
        )}
      </span>
    </label>
  )
}

export interface RadioOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

export interface RadioGroupProps {
  name: string
  value: string
  onChange: (value: string) => void
  options: RadioOption[]
  label?: string
  orientation?: 'vertical' | 'horizontal'
  className?: string
}

export function RadioGroup({
  name,
  value,
  onChange,
  options,
  label,
  orientation = 'vertical',
  className = ''
}: RadioGroupProps): React.JSX.Element {
  return (
    <fieldset className={['flex flex-col gap-2', className].filter(Boolean).join(' ')}>
      {label && (
        <legend className="mb-1 text-[15px] font-semibold leading-[22px] text-ink">{label}</legend>
      )}
      <div
        className={[
          'flex gap-2.5',
          orientation === 'horizontal' ? 'flex-wrap items-center' : 'flex-col'
        ].join(' ')}
      >
        {options.map((opt) => {
          const selected = value === opt.value
          return (
            <label
              key={opt.value}
              className={[
                'inline-flex min-h-[40px] items-start gap-2.5 rounded-[12px] border px-3 py-2 transition select-none',
                opt.disabled
                  ? 'cursor-not-allowed border-border bg-app opacity-60'
                  : selected
                    ? 'cursor-pointer border-deep bg-tint'
                    : 'cursor-pointer border-border bg-card hover:bg-app'
              ].join(' ')}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={selected}
                disabled={opt.disabled}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={[
                  'mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border',
                  selected ? 'border-deep bg-card' : 'border-muted/50 bg-card'
                ].join(' ')}
              >
                {selected && <span className="size-2.5 rounded-full bg-deep" />}
              </span>
              <span className="flex flex-col">
                <span className="text-[15px] font-semibold leading-[22px] text-ink">
                  {opt.label}
                </span>
                {opt.description && (
                  <span className="text-[13px] font-normal leading-[18px] text-muted">
                    {opt.description}
                  </span>
                )}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
