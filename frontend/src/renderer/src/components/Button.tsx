import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Loader2 } from 'lucide-react'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'md' | 'sm'
  fullWidth?: boolean
  loading?: boolean
  loadingLabel?: string
  children: ReactNode
}

/**
 * Action button mapped to Figma `Bouton` (3:1728) with all interactive states.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  loadingLabel,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps): React.JSX.Element {
  const isDisabled = Boolean(disabled || loading)

  const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: loading
      ? 'bg-tint text-deep border border-transparent'
      : 'bg-button text-card hover:bg-deep active:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep disabled:bg-border disabled:text-muted',
    secondary: loading
      ? 'bg-tint text-deep border border-border'
      : 'bg-card text-ink border border-border hover:bg-app active:bg-app focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep disabled:bg-border disabled:text-muted',
    ghost: loading
      ? 'bg-tint text-deep'
      : 'bg-transparent text-deep hover:bg-tint active:bg-mint/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep disabled:text-muted disabled:hover:bg-transparent',
    danger: loading
      ? 'bg-rose/70 text-red-text border border-danger/20'
      : 'bg-rose text-red-text border border-danger/20 hover:bg-danger/15 active:bg-danger/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:bg-border disabled:text-muted disabled:border-transparent'
  }

  const sizeClasses =
    size === 'sm'
      ? 'h-[36px] rounded-[10px] px-3.5 text-[13px] leading-[18px]'
      : 'h-[42px] rounded-[12px] px-5 text-[15px] leading-[22px]'

  return (
    <button
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={[
        'inline-flex shrink-0 items-center justify-center gap-2 font-semibold transition-colors',
        loading ? 'cursor-wait' : isDisabled ? 'cursor-not-allowed' : 'cursor-pointer',
        sizeClasses,
        variantClasses[variant],
        fullWidth ? 'w-full' : '',
        className
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading && (
        <Loader2 className="size-4 shrink-0 motion-safe:animate-spin" aria-hidden="true" />
      )}
      <span>{loading && loadingLabel ? loadingLabel : children}</span>
    </button>
  )
}
