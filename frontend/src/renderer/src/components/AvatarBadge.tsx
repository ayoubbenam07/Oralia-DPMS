import type { AvatarTone } from '../types/clinic'

interface AvatarBadgeProps {
  initials: string
  tone?: AvatarTone
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const TONE_CLASSES: Record<AvatarTone, string> = {
  teal: 'bg-tint text-deep',
  violet: 'bg-new-tint text-violet',
  amber: 'bg-amber text-amber-text',
  warning: 'bg-warning text-amber-text'
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'size-[30px] text-[13px] leading-[18px]',
  md: 'size-[34px] text-[13px] leading-[18px]',
  lg: 'size-[54px] text-[20px] leading-[28px]'
}

export function AvatarBadge({
  initials,
  tone = 'teal',
  size = 'sm',
  className = ''
}: AvatarBadgeProps): React.JSX.Element {
  return (
    <div
      className={[
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold',
        TONE_CLASSES[tone],
        SIZE_CLASSES[size],
        className
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    >
      {initials}
    </div>
  )
}
