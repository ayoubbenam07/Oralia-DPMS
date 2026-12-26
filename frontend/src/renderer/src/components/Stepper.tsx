import { Check } from 'lucide-react'

export interface StepItem {
  id: string
  label: string
  description?: string
}

export interface StepperProps {
  steps: StepItem[]
  currentStepIndex: number
  onStepClick?: (index: number) => void
  className?: string
}

/**
 * Calm horizontal stepper for multi-step guided flows (e.g. A7 tour or multi-step forms).
 */
export function Stepper({
  steps,
  currentStepIndex,
  onStepClick,
  className = ''
}: StepperProps): React.JSX.Element {
  return (
    <ol
      className={['flex flex-wrap items-center gap-3', className].filter(Boolean).join(' ')}
      aria-label="Progression"
    >
      {steps.map((step, index) => {
        const isDone = index < currentStepIndex
        const isCurrent = index === currentStepIndex
        const isClickable = Boolean(onStepClick && index <= currentStepIndex)

        return (
          <li key={step.id} className="flex items-center gap-3">
            <button
              type="button"
              disabled={!isClickable}
              onClick={() => isClickable && onStepClick?.(index)}
              className={[
                'flex items-center gap-2.5 rounded-[12px] px-2.5 py-1.5 text-left transition',
                isClickable ? 'cursor-pointer hover:bg-tint' : 'cursor-default'
              ].join(' ')}
            >
              <span
                className={[
                  'flex size-[28px] shrink-0 items-center justify-center rounded-full text-[13px] font-bold leading-[18px]',
                  isDone
                    ? 'bg-button text-card'
                    : isCurrent
                      ? 'bg-mint text-deep ring-2 ring-deep/20'
                      : 'bg-app text-muted border border-border'
                ].join(' ')}
              >
                {isDone ? <Check className="size-4" /> : index + 1}
              </span>
              <span className="flex flex-col">
                <span
                  className={[
                    'text-[13px] font-semibold leading-[18px]',
                    isCurrent ? 'text-deep' : isDone ? 'text-ink' : 'text-muted'
                  ].join(' ')}
                >
                  {step.label}
                </span>
                {step.description && (
                  <span className="text-[12px] leading-[16px] text-muted">{step.description}</span>
                )}
              </span>
            </button>
            {index < steps.length - 1 && (
              <span className="hidden h-px w-6 bg-border sm:block" aria-hidden="true" />
            )}
          </li>
        )
      })}
    </ol>
  )
}
