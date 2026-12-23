import type { ButtonHTMLAttributes, ReactNode } from 'react'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary'
  fullWidth?: boolean
  children: ReactNode
}

/**
 * Primary action button mapped to Figma `Bouton` component.
 */
export function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  children,
  ...props
}: ButtonProps): React.JSX.Element {
  const variantClasses =
    variant === 'primary'
      ? 'bg-button text-card hover:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep active:translate-y-px'
      : ''

  return (
    <button
      className={[
        'inline-flex h-[42px] cursor-pointer items-center justify-center rounded-[12px] px-5 text-[15px] font-semibold leading-[22px] transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        variantClasses,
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
