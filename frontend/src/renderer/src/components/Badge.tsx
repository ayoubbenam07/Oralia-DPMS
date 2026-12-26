import type { ReactNode } from 'react'

export type BadgeTone = 'teal' | 'mint' | 'violet' | 'amber' | 'rose' | 'neutral'

export interface BadgeProps {
  tone?: BadgeTone
  children: ReactNode
  className?: string
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  teal: 'bg-tint text-deep',
  mint: 'bg-mint text-deep',
  violet: 'bg-new-tint text-violet',
  amber: 'bg-amber text-amber-text',
  rose: 'bg-rose text-red-text',
  neutral: 'bg-app text-muted border border-border'
}

/**
 * Compact badge / counter chip complementary to StatusPill.
 */
export function Badge({ tone = 'teal', children, className = '' }: BadgeProps): React.JSX.Element {
  return (
    <span
      className={[
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-semibold leading-[18px] whitespace-nowrap',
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
