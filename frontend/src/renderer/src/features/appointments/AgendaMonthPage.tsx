import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useClinicStore } from '../../hooks/useClinicStore'
import { AgendaHeader } from './AgendaHeader'
import {
  ALGERIAN_WEEK_SHORT_DAYS,
  CLINIC_TODAY_ISO,
  findClosureForIso,
  formatMonthYearFr,
  getMonthCalendarGrid,
  parseIsoParts
} from './calendarUtils'

export function AgendaMonthPage(): React.JSX.Element {
  const { appointments, selectedAgendaDateIso, setSelectedAgendaDateIso, closures } =
    useClinicStore()
  const navigate = useNavigate()

  const initialParts = parseIsoParts(selectedAgendaDateIso) ?? { year: 2026, month: 11, day: 25 }
  const [viewMonth, setViewMonth] = useState<{ year: number; monthZero: number }>({
    year: initialParts.year,
    monthZero: initialParts.month - 1
  })

  const gridCells = useMemo(
    () => getMonthCalendarGrid(viewMonth.year, viewMonth.monthZero),
    [viewMonth.monthZero, viewMonth.year]
  )

  const countByDate = useMemo(() => {
    const counts = new Map<string, number>()
    for (const apt of appointments) {
      if (apt.status === 'CANCELLED') continue
      counts.set(apt.dateIso, (counts.get(apt.dateIso) ?? 0) + 1)
    }
    return counts
  }, [appointments])

  const stepMonth = (delta: number): void => {
    const next = new Date(Date.UTC(viewMonth.year, viewMonth.monthZero + delta, 1))
    setViewMonth({ year: next.getUTCFullYear(), monthZero: next.getUTCMonth() })
  }

  const monthTitle = formatMonthYearFr(viewMonth.year, viewMonth.monthZero)
  const activeClosure = closures[0]

  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-6">
      <AgendaHeader
        title="Agenda du mois"
        subtitle={`${monthTitle} · Activité, fermetures et congés`}
        activeView="month"
      />

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-bold leading-[28px] text-ink">{monthTitle}</h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Mois précédent"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] text-muted transition hover:bg-app hover:text-ink"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Mois suivant"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] text-muted transition hover:bg-app hover:text-ink"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-3 text-[13px] font-medium text-muted">
          {ALGERIAN_WEEK_SHORT_DAYS.map((day) => (
            <div key={day} className="px-1">
              {day}
            </div>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-7 gap-3">
          {gridCells.map((cell, idx) => {
            if (!cell.iso || cell.dayNumber === null) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="min-h-[68px] rounded-[12px] bg-app/60"
                />
              )
            }

            const closure = findClosureForIso(cell.iso, closures)
            const isSelected = cell.iso === selectedAgendaDateIso
            const count = countByDate.get(cell.iso) ?? 0
            const isPrototypeToday = cell.iso === CLINIC_TODAY_ISO

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => {
                  setSelectedAgendaDateIso(cell.iso!)
                  if (closure) {
                    navigate('/agenda/closures')
                  } else {
                    navigate('/agenda')
                  }
                }}
                className={[
                  'flex min-h-[68px] cursor-pointer flex-col items-start justify-between rounded-[12px] p-3 text-left transition',
                  isSelected
                    ? 'bg-mint ring-1 ring-deep/30'
                    : closure
                      ? 'bg-amber hover:opacity-90'
                      : cell.isClosed
                        ? 'bg-app hover:bg-border/60'
                        : 'bg-tint/75 hover:bg-mint/50'
                ].join(' ')}
              >
                <span className="text-[15px] font-semibold text-ink tabular-nums">
                  {cell.dayNumber}
                </span>
                <span
                  className={[
                    'text-[12px] font-medium',
                    isSelected
                      ? 'text-deep'
                      : closure
                        ? 'text-amber-text'
                        : cell.isClosed
                          ? 'text-muted'
                          : 'text-deep'
                  ].join(' ')}
                >
                  {cell.isClosed
                    ? 'Fermé'
                    : closure
                      ? 'Congé'
                      : isPrototypeToday
                        ? '24 rendez-vous'
                        : count > 0
                          ? `${count} rendez-vous`
                          : 'Cabinet ouvert'}
                </span>
              </button>
            )
          })}
        </div>

        {activeClosure && (
          <button
            type="button"
            onClick={() => navigate('/agenda/closures')}
            className="mt-5 inline-flex cursor-pointer text-[13px] font-semibold text-amber-text hover:underline"
          >
            Congé du {activeClosure.startDisplay} au {activeClosure.endDisplay}
          </button>
        )}
      </section>
    </div>
  )
}
