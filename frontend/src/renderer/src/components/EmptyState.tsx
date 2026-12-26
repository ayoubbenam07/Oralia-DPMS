import type { ReactNode } from 'react'
import { ShieldAlert, Users } from 'lucide-react'
import { Skeleton } from './Skeleton'

export type ContentStateVariant = 'empty' | 'error' | 'forbidden' | 'loading'

export interface EmptyStateProps {
  variant?: ContentStateVariant
  title: string
  description: string
  icon?: ReactNode
  action?: ReactNode
  className?: string
}

/**
 * Reusable content state block mapped to Figma `États de contenu` (5:37185).
 */
export function EmptyState({
  variant = 'empty',
  title,
  description,
  icon,
  action,
  className = ''
}: EmptyStateProps): React.JSX.Element {
  const badgeClasses =
    variant === 'error'
      ? 'bg-rose text-red-text'
      : variant === 'forbidden'
        ? 'bg-app text-muted'
        : 'bg-tint text-deep'

  const defaultIcon =
    variant === 'forbidden' ? <ShieldAlert className="size-5" /> : <Users className="size-5" />

  return (
    <section
      className={[
        'flex flex-col items-start gap-2 rounded-[24px] bg-card p-6 shadow-soft',
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className={['flex items-center justify-center rounded-[12px] p-2', badgeClasses].join(' ')}
        aria-hidden="true"
      >
        {icon ?? defaultIcon}
      </div>
      <h2 className="text-[20px] font-bold leading-[28px] text-ink">{title}</h2>
      <p className="text-[13px] font-medium leading-[18px] text-muted">{description}</p>
      {variant === 'loading' && <Skeleton lines={2} className="pt-1" />}
      {action && <div className="pt-2">{action}</div>}
    </section>
  )
}
