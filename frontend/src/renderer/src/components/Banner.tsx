import type { ReactNode } from 'react'
import { Clock, ShieldAlert, Users } from 'lucide-react'

export type BannerVariant = 'medical' | 'warning' | 'info'

export interface BannerProps {
  variant?: BannerVariant
  title: string
  detail?: string
  icon?: ReactNode
  action?: ReactNode
  className?: string
}

const VARIANT_CLASSES: Record<BannerVariant, string> = {
  medical: 'bg-rose text-red-text',
  warning: 'bg-amber text-amber-text',
  info: 'bg-tint text-deep'
}

/**
 * Inline alert banner mapped to Figma `Bannière d’état` (5:37087).
 */
export function Banner({
  variant = 'medical',
  title,
  detail,
  icon,
  action,
  className = ''
}: BannerProps): React.JSX.Element {
  const defaultIcon =
    variant === 'medical' ? (
      <ShieldAlert className="size-5 shrink-0" />
    ) : variant === 'warning' ? (
      <Clock className="size-5 shrink-0" />
    ) : (
      <Users className="size-5 shrink-0" />
    )

  return (
    <div
      role={variant === 'medical' ? 'alert' : 'status'}
      className={[
        'flex items-center justify-between gap-3 rounded-[12px] px-4 py-[13px]',
        VARIANT_CLASSES[variant],
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="shrink-0" aria-hidden="true">
          {icon ?? defaultIcon}
        </span>
        <div className="flex min-w-0 flex-col gap-[3px]">
          <p className="text-[15px] font-bold leading-[22px]">{title}</p>
          {detail && <p className="text-[13px] font-medium leading-[18px]">{detail}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
