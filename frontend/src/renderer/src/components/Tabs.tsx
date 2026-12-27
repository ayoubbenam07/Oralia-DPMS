import type { ReactNode } from 'react'

export interface TabItem {
  id: string
  label: string
  badge?: string | number
  disabled?: boolean
  icon?: ReactNode
}

export interface TabsProps {
  items: TabItem[]
  activeId: string
  onChange: (id: string) => void
  ariaLabel?: string
  className?: string
}

/**
 * Tabs bar mapped to Figma `Onglet` (5:37154).
 */
export function Tabs({
  items,
  activeId,
  onChange,
  ariaLabel = 'Onglets',
  className = ''
}: TabsProps): React.JSX.Element {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={['inline-flex flex-wrap items-center gap-1.5', className]
        .filter(Boolean)
        .join(' ')}
    >
      {items.map((item) => {
        const isActive = item.id === activeId
        const isDisabled = Boolean(item.disabled)
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={isDisabled}
            onClick={() => {
              if (!isDisabled) onChange(item.id)
            }}
            className={[
              'inline-flex min-h-[40px] items-center gap-2 rounded-[10px] px-4 py-2.5 text-[15px] font-semibold leading-[22px] transition-colors focus-visible:border-2 focus-visible:border-deep focus-visible:bg-card focus-visible:text-deep focus-visible:outline-none',
              isDisabled
                ? 'cursor-not-allowed bg-app text-muted opacity-70'
                : isActive
                  ? 'cursor-pointer bg-mint text-deep'
                  : 'cursor-pointer bg-card text-muted hover:bg-tint hover:text-deep'
            ].join(' ')}
          >
            {item.icon && <span className="shrink-0">{item.icon}</span>}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={[
                  'inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-bold leading-[16px]',
                  isActive ? 'bg-card text-deep' : 'bg-tint text-deep'
                ].join(' ')}
              >
                {item.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
