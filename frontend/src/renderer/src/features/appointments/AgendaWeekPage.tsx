import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useClinicStore } from '../../hooks/useClinicStore'
import type { AgendaAppointment } from '../../types/clinic'
import { AgendaHeader } from './AgendaHeader'
import {
  CLINIC_TODAY_ISO,
  addDaysIso,
  findClosureForIso,
  formatWeekRangeFr,
  getClinicWeekDays
} from './calendarUtils'

const WEEK_TIME_SLOTS = ['08:00', '09:30', '11:00', '13:00', '14:30'] as const

function getSlotBucket(time: string): (typeof WEEK_TIME_SLOTS)[number] {
  const [hStr, mStr] = time.split(':')
  const mins = Number(hStr) * 60 + Number(mStr)
  if (mins < 9 * 60 + 15) return '08:00'
  if (mins < 10 * 60 + 45) return '09:30'
  if (mins < 12 * 60 + 30) return '11:00'
  if (mins < 14 * 60) return '13:00'
  return '14:30'
}

function getShortStatusLabel(status: AgendaAppointment['status']): string {
  switch (status) {
    case 'COMPLETED':
      return 'Terminé'
    case 'ARRIVED':
      return 'Arrivé'
    case 'CONFIRMED':
      return 'Confirmé'
    case 'NO_SHOW':
      return 'Absent'
    case 'BOOKED':
    default:
      return 'Prévu'
  }
}

export function AgendaWeekPage(): React.JSX.Element {
  const { appointments, selectedAgendaDateIso, setSelectedAgendaDateIso, closures } =
    useClinicStore()
  const navigate = useNavigate()

  const weekDays = useMemo(
    () => getClinicWeekDays(selectedAgendaDateIso),
    [selectedAgendaDateIso]
  )

  const weekSubtitle = formatWeekRangeFr(selectedAgendaDateIso)

  const appointmentsByDayAndSlot = useMemo(() => {
    const map = new Map<string, AgendaAppointment[]>()
    for (const apt of appointments) {
      if (apt.status === 'CANCELLED') continue
      const bucket = getSlotBucket(apt.time)
      const key = `${apt.dateIso}__${bucket}`
      const existing = map.get(key) ?? []
      existing.push(apt)
      map.set(key, existing)
    }
    return map
  }, [appointments])

  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-6">
      <AgendaHeader title="Agenda de la semaine" subtitle={weekSubtitle} activeView="week" />

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedAgendaDateIso(addDaysIso(selectedAgendaDateIso, -7))}
              aria-label="Semaine précédente"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-app text-muted transition hover:bg-tint hover:text-deep"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedAgendaDateIso(addDaysIso(selectedAgendaDateIso, 7))}
              aria-label="Semaine suivante"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-app text-muted transition hover:bg-tint hover:text-deep"
            >
              <ChevronRight className="size-4" />
            </button>
            {selectedAgendaDateIso !== CLINIC_TODAY_ISO && (
              <button
                type="button"
                onClick={() => setSelectedAgendaDateIso(CLINIC_TODAY_ISO)}
                className="cursor-pointer rounded-[8px] bg-tint px-2.5 py-1 text-[12px] font-semibold text-deep hover:bg-mint"
              >
                Semaine actuelle
              </button>
            )}
          </div>
          <span className="text-[12px] font-medium text-muted">
            Cliquez sur un rendez-vous pour ouvrir sa fiche
          </span>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[820px]">
            {/* Day Column Headers */}
            <div className="grid grid-cols-[68px_repeat(7,minmax(0,1fr))] gap-2 pb-3">
              <div />
              {weekDays.map((day) => {
                const isSelected = day.iso === selectedAgendaDateIso
                const closure = findClosureForIso(day.iso, closures)
                return (
                  <button
                    key={day.iso}
                    type="button"
                    onClick={() => {
                      setSelectedAgendaDateIso(day.iso)
                      if (closure) {
                        navigate('/agenda/closures')
                      } else {
                        navigate('/agenda')
                      }
                    }}
                    className={[
                      'cursor-pointer rounded-[10px] px-2 py-1.5 text-left text-[14px] font-bold transition hover:bg-tint',
                      isSelected
                        ? 'text-deep'
                        : closure
                          ? 'text-amber-text'
                          : day.isClosed
                            ? 'text-muted'
                            : 'text-ink'
                    ].join(' ')}
                  >
                    {day.shortLabel} {day.dayNumber}
                  </button>
                )
              })}
            </div>

            {/* Week Slots Grid */}
            <div className="relative grid grid-cols-[68px_repeat(7,minmax(0,1fr))] gap-2">
              {/* Time Column */}
              <div className="flex flex-col">
                {WEEK_TIME_SLOTS.map((slot) => (
                  <div
                    key={slot}
                    className="flex h-[84px] items-start pt-1 text-[13px] font-medium text-muted tabular-nums"
                  >
                    {slot}
                  </div>
                ))}
              </div>

              {/* 7 Day Columns */}
              {weekDays.map((day) => {
                const isSelected = day.iso === selectedAgendaDateIso
                const closure = findClosureForIso(day.iso, closures)

                return (
                  <div
                    key={day.iso}
                    className={[
                      'flex flex-col rounded-[16px] p-1.5',
                      day.isClosed
                        ? 'bg-app'
                        : closure
                          ? 'bg-amber/60'
                          : isSelected
                            ? 'bg-tint/70'
                            : 'bg-transparent'
                    ].join(' ')}
                  >
                    {day.isClosed ? (
                      <div className="px-2 py-2 text-[13px] font-medium text-muted">Fermé</div>
                    ) : closure ? (
                      <button
                        type="button"
                        onClick={() => navigate('/agenda/closures')}
                        className="cursor-pointer px-2 py-2 text-left text-[13px] font-semibold text-amber-text hover:underline"
                      >
                        Congé
                      </button>
                    ) : (
                      WEEK_TIME_SLOTS.map((slot) => {
                        const slotItems =
                          appointmentsByDayAndSlot.get(`${day.iso}__${slot}`) ?? []
                        return (
                          <div
                            key={`${day.iso}-${slot}`}
                            className="flex min-h-[84px] flex-col gap-1 border-t border-border/60 py-1.5"
                          >
                            {slotItems.slice(0, 2).map((apt) => (
                              <button
                                key={apt.id}
                                type="button"
                                onClick={() => navigate(`/agenda/appointment/${apt.id}`)}
                                className="flex w-full cursor-pointer flex-col rounded-[12px] bg-mint px-2.5 py-2 text-left transition hover:ring-1 hover:ring-deep"
                              >
                                <span
                                  className={[
                                    'inline-flex items-center gap-1.5 truncate text-[13px] font-bold',
                                    apt.medicalAlert ? 'text-red-text' : 'text-ink'
                                  ].join(' ')}
                                >
                                  {apt.medicalAlert && (
                                    <span className="size-1.5 shrink-0 rounded-full bg-danger" />
                                  )}
                                  <span className="truncate">{apt.patientName}</span>
                                </span>
                                <span className="mt-0.5 text-[12px] font-medium text-deep">
                                  {getShortStatusLabel(apt.status)}
                                </span>
                              </button>
                            ))}
                            {slotItems.length > 2 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedAgendaDateIso(day.iso)
                                  navigate('/agenda')
                                }}
                                className="cursor-pointer px-1 text-left text-[11px] font-semibold text-deep hover:underline"
                              >
                                +{slotItems.length - 2} autres RDV
                              </button>
                            )}
                          </div>
                        )
                      })
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
