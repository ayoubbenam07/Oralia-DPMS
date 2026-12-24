import type { ButtonHTMLAttributes, ReactNode } from 'react'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'md' | 'sm'
  fullWidth?: boolean
  children: ReactNode
}

/**
 * Action button mapped to Figma `Bouton` component.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  ...props
}: ButtonProps): React.JSX.Element {
  const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-button text-card hover:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep active:translate-y-px',
    secondary:
      'bg-card text-ink border border-border hover:bg-app focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep active:translate-y-px',
    ghost:
      'bg-transparent text-deep hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep',
    danger:
      'bg-rose text-red-text border border-danger/20 hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger'
  }

  const sizeClasses =
    size === 'sm'
      ? 'h-[36px] rounded-[10px] px-3.5 text-[13px] leading-[18px]'
      : 'h-[42px] rounded-[12px] px-5 text-[15px] leading-[22px]'

  return (
    <button
      className={[
        'inline-flex cursor-pointer items-center justify-center gap-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        sizeClasses,
        variantClasses[variant],
        fullWidth ? 'w-full' : '',
        className
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </button>
  )
}
