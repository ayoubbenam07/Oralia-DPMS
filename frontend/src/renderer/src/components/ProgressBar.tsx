export interface ProgressBarProps {
  value: number
  max?: number
  label?: string
  showValue?: boolean
  tone?: 'teal' | 'warning' | 'danger'
  className?: string
}

const FILL_CLASSES: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  teal: 'bg-action',
  warning: 'bg-warning',
  danger: 'bg-danger'
}

export function ProgressBar({
  value,
  max = 100,
  label,
  showValue = false,
  tone = 'teal',
  className = ''
}: ProgressBarProps): React.JSX.Element {
  const safeMax = max > 0 ? max : 100
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)))

  return (
    <div className={['flex flex-col gap-1.5', className].filter(Boolean).join(' ')}>
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 text-[13px] font-semibold leading-[18px]">
          {label && <span className="text-ink">{label}</span>}
          {showValue && <span className="text-deep">{pct} %</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? 'Progression'}
        className="h-2 w-full overflow-hidden rounded-full bg-border"
      >
        <div
          className={[
            'h-full rounded-full transition-[width] duration-300',
            FILL_CLASSES[tone]
          ].join(' ')}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
