import { Clock, ShieldCheck, Users, X } from 'lucide-react'

export type ToastVariant = 'success' | 'error' | 'info'

export interface ToastProps {
  title: string
  detail?: string
  variant?: ToastVariant
  actionLabel?: string
  onAction?: () => void
  onClose?: () => void
  floating?: boolean
  className?: string
}

const VARIANT_CLASSES: Record<ToastVariant, string> = {
  success: 'bg-tint text-deep border-deep/15',
  error: 'bg-rose text-red-text border-danger/20',
  info: 'bg-card text-muted border-border'
}

/**
 * Temporary notification toast mapped to Figma `Notification temporaire` (5:37109).
 */
export function Toast({
  title,
  detail,
  variant = 'success',
  actionLabel,
  onAction,
  onClose,
  floating = false,
  className = ''
}: ToastProps): React.JSX.Element {
  const icon =
    variant === 'success' ? (
      <ShieldCheck className="size-5 shrink-0" />
    ) : variant === 'error' ? (
      <Clock className="size-5 shrink-0" />
    ) : (
      <Users className="size-5 shrink-0" />
    )

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={[
        'flex items-center gap-3 rounded-[12px] border px-4 py-[13px]',
        floating ? 'fixed right-6 bottom-12 z-50 max-w-[440px] shadow-card' : 'shadow-soft',
        VARIANT_CLASSES[variant],
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="shrink-0" aria-hidden="true">
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <p className="text-[15px] font-bold leading-[22px]">{title}</p>
        {detail && <p className="text-[13px] font-medium leading-[18px]">{detail}</p>}
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="ml-1 shrink-0 cursor-pointer rounded-[8px] px-2 py-1 text-[13px] font-bold underline-offset-2 hover:underline"
        >
          {actionLabel}
        </button>
      )}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la notification"
          className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-[8px] opacity-80 transition hover:bg-black/5 hover:opacity-100"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}
