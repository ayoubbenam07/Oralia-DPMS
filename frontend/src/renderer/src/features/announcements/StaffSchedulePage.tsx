import { CalendarDays } from 'lucide-react'
import { StatusPill } from '../../components/StatusPill'
import { NOVEMBER_2026_SCHEDULE } from '../../data/announcementsMockData'
import { TeamTabs } from './TeamTabs'

const WEEKDAYS = ['Sam.', 'Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.']

export function StaffSchedulePage(): React.JSX.Element {
  // November 1, 2026 is Sunday -> 1 leading empty cell in a Sam..Ven grid
  const leadingEmptyCells = 1

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div>
        <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Planning du personnel
        </h1>
        <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
          Présences et fermeture du cabinet · Novembre 2026.
        </p>
      </div>

      <TeamTabs />

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-[12px] bg-tint text-deep">
              <CalendarDays className="size-4" />
            </div>
            <h2 className="text-[20px] font-bold leading-[28px] text-ink">Novembre 2026</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone="teal">Équipe au cabinet</StatusPill>
            <StatusPill tone="neutral">Fermé (Vendredi)</StatusPill>
            <StatusPill tone="amber">Fermeture exceptionnelle</StatusPill>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-2">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-2 text-center text-[13px] font-semibold text-muted">
              {day}
            </div>
          ))}

          {Array.from({ length: leadingEmptyCells }, (_, idx) => (
            <div key={`empty-${idx}`} className="min-h-[84px] rounded-[14px] bg-app/40" />
          ))}

          {NOVEMBER_2026_SCHEDULE.map((item) => {
            const cellClass =
              item.status === 'CLOSURE'
                ? 'border-amber-text/30 bg-amber text-amber-text'
                : item.status === 'CLOSED'
                  ? 'border-border bg-app text-muted'
                  : 'border-border bg-tint/50 text-ink'

            return (
              <div
                key={item.day}
                className={[
                  'flex min-h-[84px] flex-col justify-between rounded-[14px] border p-2.5',
                  cellClass
                ].join(' ')}
              >
                <span className="text-[14px] font-bold tabular-nums">{item.day}</span>
                <span className="text-[12px] font-semibold leading-[16px]">{item.note}</span>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
