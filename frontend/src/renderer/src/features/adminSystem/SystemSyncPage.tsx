import { HardDrive, Link2, MonitorSmartphone, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/Button'
import { StatusPill } from '../../components/StatusPill'
import { SYSTEM_STATUS_CARDS } from '../../data/adminSystemMockData'
import { SystemTabs } from './SystemTabs'

const ICONS = {
  'sys-lan': MonitorSmartphone,
  'sys-oralia': Link2,
  'sys-disk': HardDrive
} as const

export function SystemSyncPage(): React.JSX.Element {
  const [checkedAt, setCheckedAt] = useState('10:42')

  function handleCheckNow(): void {
    const now = new Date()
    setCheckedAt(
      `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    )
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[13px] font-semibold text-muted">Administration</div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Système et synchronisation
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Contrôlez la liaison locale, le Lien Oralia et le stockage.
          </p>
        </div>

        <Button type="button" variant="secondary" onClick={handleCheckNow}>
          <RefreshCw className="size-4" />
          Actualiser ({checkedAt})
        </Button>
      </div>

      <SystemTabs />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {SYSTEM_STATUS_CARDS.map((card) => {
          const Icon = ICONS[card.id as keyof typeof ICONS] ?? HardDrive
          return (
            <section
              key={card.id}
              className="flex flex-col justify-between gap-4 rounded-[24px] bg-card p-6 shadow-soft"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-10 items-center justify-center rounded-[12px] bg-tint text-deep">
                    <Icon className="size-5" />
                  </div>
                  <h2 className="text-[16px] font-bold text-ink">{card.category}</h2>
                </div>
                <StatusPill tone={card.tone}>{card.statusLabel}</StatusPill>
              </div>

              <div className="text-[26px] font-bold leading-[34px] text-ink">{card.value}</div>

              <p className="text-[14px] leading-[20px] text-muted">{card.detail}</p>
            </section>
          )
        })}
      </div>
    </div>
  )
}
