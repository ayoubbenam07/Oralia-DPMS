import type { ReactNode } from 'react'
import type { PillTone } from '../types/clinic'

interface StatusPillProps {
  tone?: PillTone
  children: ReactNode
  className?: string
}

const TONE_CLASSES: Record<PillTone, string> = {
  teal: 'bg-tint text-deep',
  violet: 'bg-new-tint text-violet',
  amber: 'bg-amber text-amber-text',
  rose: 'bg-rose text-red-text',
  neutral: 'bg-app text-muted'
}

/**
 * Status pill mapped to Figma `Puce d'état`.
 */
export function StatusPill({
  tone = 'teal',
  children,
  className = ''
}: StatusPillProps): React.JSX.Element {
  return (
    <span
      className={[
        'inline-flex shrink-0 items-center rounded-full px-[9px] py-[3px] text-[13px] font-semibold leading-[18px] whitespace-nowrap',
        TONE_CLASSES[tone],
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </span>
  )
}
