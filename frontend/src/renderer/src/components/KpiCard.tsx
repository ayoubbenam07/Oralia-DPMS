import type { ReactNode } from 'react'
import { StatusPill } from './StatusPill'

interface KpiCardProps {
  icon: ReactNode
  label: string
  value: string
  variation: string
}

/**
 * KPI synthesis card mapped to Figma `Indicateur de synthèse`.
 */
export function KpiCard({ icon, label, value, variation }: KpiCardProps): React.JSX.Element {
  return (
    <div className="flex h-[114px] flex-col justify-between rounded-[24px] bg-card px-5 pt-[15px] pb-[13px] shadow-soft">
      <div className="flex items-center gap-2">
        <div className="flex size-[30px] shrink-0 items-center justify-center rounded-[10px] bg-tint text-deep">
          {icon}
        </div>
        <span className="truncate text-[15px] font-semibold leading-[22px] text-muted">
          {label}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          {value}
        </span>
        <StatusPill tone="teal">{variation}</StatusPill>
      </div>
    </div>
  )
}
