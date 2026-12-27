import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Printer } from 'lucide-react'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { StatusPill } from '../../components/StatusPill'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { isAssistantReadOnly } from '../../lib/permissions'
import type { AgendaAppointment } from '../../types/clinic'
import { AgendaHeader } from './AgendaHeader'
import { MiniMonthCalendar } from './MiniMonthCalendar'
import {
  CLINIC_TODAY_ISO,
  addDaysIso,
  findClosureForIso,
  formatDayContextSubtitle,
  formatIsoLongFr,
  getUtcDayOfWeek,
  isWeeklyHolidayIso
} from './calendarUtils'
import { useAppointmentsByDateQuery, useQuotaStatusQuery } from './useAppointmentQueries'

function getStatusLabel(status: AgendaAppointment['status']): string {
  switch (status) {
    case 'ARRIVED':
      return 'Arrivé'
    case 'CONFIRMED':
      return 'Confirmé'
    case 'COMPLETED':
      return 'Terminé'
    case 'CANCELLED':
      return 'Annulé'
    case 'NO_SHOW':
      return 'Absent'
    case 'BOOKED':
    default:
      return 'Prévu'
  }
}

export function AgendaDayPage(): React.JSX.Element {
  const { persona } = useAuth()
  const {
    appointments,
    selectedAgendaDateIso,
    setSelectedAgendaDateIso,
    closures,
    openAppointmentDrawer
  } = useClinicStore()
  const navigate = useNavigate()

  const [showAfternoon, setShowAfternoon] = useState(false)

  useAppointmentsByDateQuery(selectedAgendaDateIso)
  const quotaQuery = useQuotaStatusQuery(selectedAgendaDateIso)

  const isAssistant = persona.role === 'ASSISTANT'
  const readOnlyAssistant = isAssistant && isAssistantReadOnly()
  const isInformaticienne = persona.role === 'INFORMATICIENNE'
  const isDentist = persona.role === 'DENTIST'

  // Support ← / → day navigation per ShortcutsModal (`Jour précédent / suivant dans l'agenda`)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setSelectedAgendaDateIso(addDaysIso(selectedAgendaDateIso, -1))
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        setSelectedAgendaDateIso(addDaysIso(selectedAgendaDateIso, 1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedAgendaDateIso, setSelectedAgendaDateIso])

  const dayAppointments = useMemo(
    () =>
      appointments
        .filter((a) => a.dateIso === selectedAgendaDateIso && a.status !== 'CANCELLED')
        .sort((a, b) => a.time.localeCompare(b.time)),
    [appointments, selectedAgendaDateIso]
  )

  const morningAppointments = useMemo(
    () => dayAppointments.filter((a) => a.shift === 'MORNING_4H'),
    [dayAppointments]
  )

  const afternoonAppointments = useMemo(
    () => dayAppointments.filter((a) => a.shift === 'AFTERNOON_3H'),
    [dayAppointments]
  )

  const isWeeklyClosed = isWeeklyHolidayIso(selectedAgendaDateIso)
  const activeClosure = findClosureForIso(selectedAgendaDateIso, closures)
  const isPrototypeToday = selectedAgendaDateIso === CLINIC_TODAY_ISO

  const newPatientCount = isPrototypeToday
    ? (quotaQuery.data?.newPatientCount ?? 10)
    : dayAppointments.filter((a) => a.isNewPatient).length
  const totalDayCount = isPrototypeToday
    ? Math.max(quotaQuery.data?.totalCount ?? 24, 24)
    : dayAppointments.length

  const subtitle = `${formatIsoLongFr(selectedAgendaDateIso)} · ${formatDayContextSubtitle(selectedAgendaDateIso)}`

  // Include the 10:45 free slot on prototype day (25/11/2026) matching D1.png
  const morningRowsWithGap = useMemo(() => {
    const rows: Array<
      | { kind: 'appointment'; appointment: AgendaAppointment }
      | { kind: 'free'; time: string }
    > = morningAppointments.map((appointment) => ({ kind: 'appointment', appointment }))

    if (isPrototypeToday && !morningAppointments.some((a) => a.time === '10:45')) {
      rows.push({ kind: 'free', time: '10:45' })
    }

    return rows.sort((a, b) => {
      const timeA = a.kind === 'appointment' ? a.appointment.time : a.time
      const timeB = b.kind === 'appointment' ? b.appointment.time : b.time
      return timeA.localeCompare(timeB)
    })
  }, [isPrototypeToday, morningAppointments])

  return (
    <div id="agenda-print" className="mx-auto flex max-w-[1160px] flex-col gap-6">
      <AgendaHeader title="Agenda du jour" subtitle={subtitle} activeView="day" />

      {/* Role-specific guidance strip for Informaticienne */}
      {isInformaticienne && (
        <div className="print-hidden flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-border bg-tint/60 px-4 py-2.5 text-[13px] font-medium text-ink">
          <span>
            Mode dossiers ({persona.pcStation}) · Les nouveaux patients nécessitant une anamnèse
            sont signalés ci-dessous.
          </span>
          <button
            type="button"
            onClick={() => navigate('/patients')}
            className="cursor-pointer font-bold text-deep hover:underline"
          >
            Ouvrir les dossiers ›
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Main Day Schedule Card */}
        <section className="flex flex-col gap-6 rounded-[24px] bg-card p-6 shadow-soft lg:col-span-8">
          <div className="print-hidden flex items-center justify-between gap-3 border-b border-border pb-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedAgendaDateIso(addDaysIso(selectedAgendaDateIso, -1))}
                aria-label="Jour précédent"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-app text-muted transition hover:bg-tint hover:text-deep"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedAgendaDateIso(addDaysIso(selectedAgendaDateIso, 1))}
                aria-label="Jour suivant"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-app text-muted transition hover:bg-tint hover:text-deep"
              >
                <ChevronRight className="size-4" />
              </button>
              {selectedAgendaDateIso !== CLINIC_TODAY_ISO && (
                <button
                  type="button"
                  onClick={() => setSelectedAgendaDateIso(CLINIC_TODAY_ISO)}
                  className="ml-1 cursor-pointer rounded-[8px] bg-tint px-2.5 py-1 text-[12px] font-semibold text-deep hover:bg-mint"
                >
                  Aujourd’hui (25/11)
                </button>
              )}
            </div>
            <span className="text-[12px] font-medium text-muted">Raccourcis : ← / →</span>
          </div>

          {isWeeklyClosed ? (
            <EmptyState
              variant="empty"
              title="Cabinet fermé"
              description={`Le cabinet est fermé le ${getUtcDayOfWeek(selectedAgendaDateIso) === 5 ? 'vendredi' : 'dimanche'} (repos hebdomadaire). Sélectionnez un autre jour dans le calendrier.`}
              action={
                <Button type="button" onClick={() => setSelectedAgendaDateIso(CLINIC_TODAY_ISO)}>
                  Revenir au mercredi 25/11
                </Button>
              }
            />
          ) : activeClosure ? (
            <div className="flex flex-col gap-4 rounded-[18px] bg-amber/70 p-5">
              <div>
                <h2 className="text-[20px] font-bold leading-[28px] text-amber-text">
                  {activeClosure.title}
                </h2>
                <p className="mt-1 text-[15px] text-ink">
                  Du {activeClosure.startDisplay} au {activeClosure.endDisplay} ·{' '}
                  {activeClosure.reopenDisplay}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button type="button" onClick={() => navigate('/agenda/closures')}>
                  Voir les {activeClosure.items.length} rendez-vous à reprogrammer
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Matin · 08:00–12:00 */}
              <div>
                <h2 className="text-[20px] font-bold leading-[28px] text-ink">
                  Matin · 08:00–12:00
                </h2>
                <p className="mt-0.5 text-[13px] font-normal leading-[18px] text-muted">
                  Priorité nouveaux patients et actes longs
                </p>

                <div className="mt-4">
                  <div className="grid grid-cols-[72px_1fr] border-b border-border pb-2 text-[13px] font-semibold text-muted">
                    <span>Heure</span>
                    <span>Rendez-vous</span>
                  </div>

                  {morningRowsWithGap.length === 0 ? (
                    <p className="py-5 text-[14px] text-muted">
                      Aucun rendez-vous programmé le matin pour cette date.
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-col gap-2">
                      {morningRowsWithGap.map((row) => {
                        if (row.kind === 'free') {
                          return (
                            <div
                              key={`free-${row.time}`}
                              className="grid grid-cols-[72px_1fr] items-center py-2 text-[15px]"
                            >
                              <span className="font-medium text-ink tabular-nums">{row.time}</span>
                              <div className="flex items-center justify-between px-3">
                                <span className="text-muted">—</span>
                                {!readOnlyAssistant && persona.role !== 'ASSISTANT' && (
                                  <button
                                    type="button"
                                    onClick={() => openAppointmentDrawer()}
                                    className="print-hidden cursor-pointer text-[13px] font-semibold text-deep opacity-70 transition hover:opacity-100 hover:underline"
                                  >
                                    Créneau libre · Fixer un RDV
                                  </button>
                                )}
                              </div>
                            </div>
                          )
                        }

                        const apt = row.appointment
                        const isCompleted = apt.status === 'COMPLETED'

                        return (
                          <div
                            key={apt.id}
                            className="grid grid-cols-[72px_1fr] items-center gap-2"
                          >
                            <span className="text-[15px] font-medium text-ink tabular-nums">
                              {apt.time}
                            </span>
                            <button
                              type="button"
                              onClick={() => navigate(`/agenda/appointment/${apt.id}`)}
                              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] bg-tint/85 px-4 py-2.5 text-left transition hover:bg-mint/55 focus-visible:outline-2 focus-visible:outline-deep"
                            >
                              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-1">
                                <span className="inline-flex min-w-[165px] items-center gap-2 text-[15px] font-semibold text-ink">
                                  {apt.medicalAlert && (
                                    <span
                                      className="size-2 shrink-0 rounded-full bg-danger"
                                      title={
                                        isDentist || isAssistant
                                          ? apt.medicalAlert
                                          : 'Vigilance médicale signalée'
                                      }
                                    />
                                  )}
                                  <span className="truncate">{apt.patientName}</span>
                                </span>
                                <span className="text-[14px] text-muted">{apt.reason}</span>
                                {isInformaticienne && apt.isNewPatient && (
                                  <StatusPill tone="violet">Nouveau · Anamnèse</StatusPill>
                                )}
                              </div>

                              <span
                                className={[
                                  'inline-flex shrink-0 items-center rounded-[10px] border px-3 py-1 text-[13px] font-semibold',
                                  isCompleted
                                    ? 'border-border bg-app text-muted'
                                    : apt.status === 'BOOKED'
                                      ? 'border-border bg-card text-ink'
                                      : 'border-deep/30 bg-card text-deep'
                                ].join(' ')}
                              >
                                {getStatusLabel(apt.status)}
                              </span>
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Après-midi · 13:00–16:00 */}
              <div className="border-t border-border pt-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-[20px] font-bold leading-[28px] text-ink">
                      Après-midi · 13:00–16:00
                    </h2>
                    <p className="mt-0.5 text-[13px] font-normal leading-[18px] text-muted">
                      Suivis et séances courtes
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAfternoon((prev) => !prev)}
                    aria-expanded={showAfternoon}
                    className="print-hidden cursor-pointer text-[14px] font-bold text-deep hover:underline"
                  >
                    {showAfternoon
                      ? 'Masquer l’après-midi'
                      : `Voir l’après-midi (${afternoonAppointments.length}) ›`}
                  </button>
                </div>

                {showAfternoon && (
                  <div className="mt-4 flex flex-col gap-2">
                    {afternoonAppointments.length === 0 ? (
                      <p className="text-[14px] text-muted">
                        Aucun rendez-vous prévu cet après-midi.
                      </p>
                    ) : (
                      afternoonAppointments.map((apt) => (
                        <div
                          key={apt.id}
                          className="grid grid-cols-[72px_1fr] items-center gap-2"
                        >
                          <span className="text-[15px] font-medium text-ink tabular-nums">
                            {apt.time}
                          </span>
                          <button
                            type="button"
                            onClick={() => navigate(`/agenda/appointment/${apt.id}`)}
                            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] bg-tint/85 px-4 py-2.5 text-left transition hover:bg-mint/55"
                          >
                            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-1">
                              <span className="min-w-[165px] truncate text-[15px] font-semibold text-ink">
                                {apt.patientName}
                              </span>
                              <span className="text-[14px] text-muted">{apt.reason}</span>
                            </div>
                            <span className="inline-flex shrink-0 items-center rounded-[10px] border border-deep/30 bg-card px-3 py-1 text-[13px] font-semibold text-deep">
                              {getStatusLabel(apt.status)}
                            </span>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        {/* Right Sidebar Column: Quota Pill + Mini Month Calendar + Print */}
        <aside className="print-hidden flex flex-col gap-4 lg:col-span-4">
          <div className="flex items-center">
            <span className="inline-flex items-center rounded-full bg-tint px-3.5 py-1.5 text-[13px] font-semibold text-deep">
              {newPatientCount} nouveaux / {totalDayCount} · cible 40 %
            </span>
          </div>

          <MiniMonthCalendar
            selectedDateIso={selectedAgendaDateIso}
            closures={closures}
            onSelectDate={setSelectedAgendaDateIso}
            onOpenClosure={() => navigate('/agenda/closures')}
          />

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center gap-2 self-start px-1 text-[14px] font-bold text-deep hover:underline"
          >
            <Printer className="size-4" aria-hidden="true" />
            <span>Imprimer l’agenda du jour</span>
          </button>
        </aside>
      </div>
    </div>
  )
}
