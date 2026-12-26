import { useState, type ReactNode } from 'react'

export interface TooltipProps {
  content: string
  side?: 'top' | 'bottom'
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
            'pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 rounded-[10px] border border-border bg-card px-2.5 py-1.5 text-[13px] font-medium leading-[18px] whitespace-nowrap text-ink shadow-card',
            side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          ].join(' ')}
        >
          {content}
        </span>
      )}
    </span>
  )
}
