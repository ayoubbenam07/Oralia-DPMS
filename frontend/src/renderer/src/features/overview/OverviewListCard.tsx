import type { ReactNode } from 'react'
import { AvatarBadge } from '../../components/AvatarBadge'
import { StatusPill } from '../../components/StatusPill'
import type { AvatarTone } from '../../types/clinic'

export interface OverviewListRow {
  id: string
  title: string
  subtitle: string
  rightLabel: string
  rightTone?: 'muted' | 'violet' | 'amber' | 'danger'
  avatarInitials?: string
  avatarTone?: AvatarTone
  dotSeverity?: 'danger' | 'warning'
  onClick?: () => void
}

interface OverviewListCardProps {
  title: string
  count: number
  actionLabel?: string
  onActionClick?: () => void
  rows: OverviewListRow[]
  footer?: ReactNode
}

const RIGHT_TONE_CLASSES: Record<NonNullable<OverviewListRow['rightTone']>, string> = {
  muted: 'text-muted',
  violet: 'text-violet',
  amber: 'text-amber-text',
  danger: 'text-red-text'
}

export function OverviewListCard({
  title,
  count,
  actionLabel = 'Voir tout ›',
  onActionClick,
  rows,
  footer
}: OverviewListCardProps): React.JSX.Element {
  return (
    <section className="flex flex-col rounded-[24px] bg-card px-6 py-[18px] shadow-soft">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">{title}</h2>
          <StatusPill tone="teal">{count}</StatusPill>
        </div>

        {onActionClick && (
          <button
            type="button"
            onClick={onActionClick}
            className="cursor-pointer text-[13px] font-bold leading-[18px] text-deep hover:underline"
          >
            {actionLabel}
          </button>
        )}
      </div>

      <div className="divide-y divide-border">
        {rows.map((row) => (
          <div
            key={row.id}
            onClick={row.onClick}
            onKeyDown={(e) => {
              if (row.onClick && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault()
                row.onClick()
              }
            }}
            role={row.onClick ? 'button' : undefined}
            tabIndex={row.onClick ? 0 : undefined}
            className={[
              'flex items-center justify-between gap-3 py-[9px]',
              row.onClick ? 'cursor-pointer rounded-[10px] px-1 transition hover:bg-app' : ''
            ].join(' ')}
          >
            <div className="flex min-w-0 items-center gap-3">
              {row.avatarInitials ? (
                <AvatarBadge
                  initials={row.avatarInitials}
                  tone={row.avatarTone ?? 'teal'}
                  size="sm"
                />
              ) : row.dotSeverity ? (
                <span
                  className={[
                    'mx-2 size-2 shrink-0 rounded-full',
                    row.dotSeverity === 'danger' ? 'bg-danger' : 'bg-warning'
                  ].join(' ')}
                  aria-hidden="true"
                />
              ) : null}

              <div className="min-w-0">
                <div className="truncate text-[15px] font-semibold leading-[22px] text-ink">
                  {row.title}
                </div>
                <div className="truncate text-[13px] font-medium leading-[18px] text-muted">
                  {row.subtitle}
                </div>
              </div>
            </div>

            <span
              className={[
                'shrink-0 text-[13px] font-semibold leading-[18px]',
                RIGHT_TONE_CLASSES[row.rightTone ?? 'muted']
              ].join(' ')}
            >
              {row.rightLabel}
            </span>
          </div>
        ))}
      </div>

      {footer && <div className="mt-3">{footer}</div>}
    </section>
  )
}
