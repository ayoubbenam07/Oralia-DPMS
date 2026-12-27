import { useState, type ReactNode } from 'react'

export interface TooltipProps {
  content: string
  side?: 'top' | 'bottom' | 'right'
  children: ReactNode
  className?: string
}

/**
 * Calm high-contrast tooltip respecting the light-surface Oralia aesthetic.
 */
export function Tooltip({
  content,
  side = 'top',
  children,
  className = ''
}: TooltipProps): React.JSX.Element {
  const [open, setOpen] = useState(false)

  const positionClass =
    side === 'right'
      ? 'left-full top-1/2 ml-2 -translate-y-1/2'
      : side === 'top'
        ? 'bottom-full left-1/2 mb-2 -translate-x-1/2'
        : 'top-full left-1/2 mt-2 -translate-x-1/2'

  return (
    <span
      className={['relative inline-flex items-center', className].filter(Boolean).join(' ')}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && content && (
        <span
          role="tooltip"
          className={[
            'pointer-events-none absolute z-50 rounded-[10px] border border-border bg-card px-2.5 py-1.5 text-[13px] font-medium leading-[18px] whitespace-nowrap text-ink shadow-card',
            positionClass
          ].join(' ')}
        >
          {content}
        </span>
      )}
    </span>
  )
}
