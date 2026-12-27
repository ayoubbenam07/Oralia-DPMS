import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { DatePicker } from '../../components/DatePicker'
import type { ClinicClosurePeriod } from '../../types/clinic'
import {
  ALGERIAN_WEEK_SHORT_DAYS,
  findClosureForIso,
  formatMonthYearFr,
  getMonthCalendarGrid,
  parseIsoParts,
  parseManualDateToIso
} from './calendarUtils'

interface MiniMonthCalendarProps {
  selectedDateIso: string
  closures: ClinicClosurePeriod[]
  onSelectDate: (iso: string) => void
  onOpenClosure: (closureId: string) => void
}

export function MiniMonthCalendar({
  selectedDateIso,
  closures,
  onSelectDate,
  onOpenClosure
}: MiniMonthCalendarProps): React.JSX.Element {
  const selectedParts = parseIsoParts(selectedDateIso) ?? { year: 2026, month: 11, day: 25 }
  const [viewMonth, setViewMonth] = useState<{ year: number; monthZero: number }>({
    year: selectedParts.year,
    monthZero: selectedParts.month - 1
  })
  const [manualJump, setManualJump] = useState('')
  const [jumpError, setJumpError] = useState<string | undefined>(undefined)

  const gridCells = useMemo(
    () => getMonthCalendarGrid(viewMonth.year, viewMonth.monthZero),
    [viewMonth.monthZero, viewMonth.year]
  )

  const stepMonth = (delta: number): void => {
    const next = new Date(Date.UTC(viewMonth.year, viewMonth.monthZero + delta, 1))
    setViewMonth({ year: next.getUTCFullYear(), monthZero: next.getUTCMonth() })
  }

  const handleManualJumpChange = (nextVal: string): void => {
    setManualJump(nextVal)
    setJumpError(undefined)
    if (nextVal.length === 10) {
      const iso = parseManualDateToIso(nextVal)
      if (!iso) {
        setJumpError('Format attendu : JJ/MM/AAAA')
        return
      }
      const parts = parseIsoParts(iso)
      if (parts) {
        setViewMonth({ year: parts.year, monthZero: parts.month - 1 })
      }
      onSelectDate(iso)
    }
  }

  const activeClosure = closures[0]

  return (
    <div className="rounded-[24px] bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <h3 className="text-[18px] font-bold leading-[24px] text-ink">
          {formatMonthYearFr(viewMonth.year, viewMonth.monthZero)}
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => stepMonth(-1)}
            aria-label="Mois précédent"
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-muted transition hover:bg-app hover:text-ink"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => stepMonth(1)}
            aria-label="Mois suivant"
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-muted transition hover:bg-app hover:text-ink"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[12px] font-medium text-muted">
        {ALGERIAN_WEEK_SHORT_DAYS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1 text-center text-[13px]">
        {gridCells.map((cell, idx) => {
          if (!cell.iso || cell.dayNumber === null) {
            return <div key={`empty-${idx}`} className="h-8" />
          }
          const closure = findClosureForIso(cell.iso, closures)
          const isSelected = cell.iso === selectedDateIso

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelectDate(cell.iso!)}
              title={closure ? `${closure.title}` : cell.isClosed ? 'Cabinet fermé' : undefined}
              className={[
                'flex h-8 w-full cursor-pointer items-center justify-center rounded-[8px] tabular-nums transition',
                isSelected
                  ? 'bg-mint font-bold text-deep'
                  : closure
                    ? 'bg-amber font-semibold text-amber-text hover:opacity-90'
                    : cell.isClosed
                      ? 'bg-app font-medium text-muted/80 hover:bg-border/60'
                      : 'font-medium text-ink hover:bg-tint hover:text-deep'
              ].join(' ')}
            >
              {cell.dayNumber}
            </button>
          )
        })}
      </div>

      {activeClosure && (
        <button
          type="button"
          onClick={() => onOpenClosure(activeClosure.id)}
          className="mt-4 block cursor-pointer text-left text-[13px] font-medium text-amber-text hover:underline"
        >
          Congé du {activeClosure.startDisplay} au {activeClosure.endDisplay}
        </button>
      )}

      <div className="mt-4 border-t border-border pt-3.5">
        <DatePicker
          label="Aller à une date (saisie manuelle)"
          value={manualJump}
          onChange={handleManualJumpChange}
          error={jumpError}
          placeholder="JJ/MM/AAAA"
        />
      </div>
    </div>
  )
}
