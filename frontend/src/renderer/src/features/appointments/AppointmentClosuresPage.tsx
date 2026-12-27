import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, CalendarPlus, Lock } from 'lucide-react'
import { Button } from '../../components/Button'
import { DatePicker } from '../../components/DatePicker'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { can, isAssistantReadOnly } from '../../lib/permissions'
import { parseManualDateToIso } from './calendarUtils'

export function AppointmentClosuresPage(): React.JSX.Element {
  const { persona } = useAuth()
  const {
    closures,
    notifyClosurePatient,
    addClosurePeriod,
    lastClosureCallPatient,
    openAppointmentDrawer
  } = useClinicStore()
  const navigate = useNavigate()

  const [newClosureOpen, setNewClosureOpen] = useState(false)
  const [closureTitle, setClosureTitle] = useState('Congé annuel')
  const [startManual, setStartManual] = useState('')
  const [endManual, setEndManual] = useState('')
  const [reopenDisplay, setReopenDisplay] = useState('')
  const [formError, setFormError] = useState<string | undefined>(undefined)

  const activeClosure = closures[0]

  const readOnlyAssistant = persona.role === 'ASSISTANT' && isAssistantReadOnly()
  const canReschedule = persona.role !== 'ASSISTANT' && !readOnlyAssistant
  const canPublishClosure = can(persona.role, 'announcements_publish')

  if (!activeClosure) {
    return (
      <div className="mx-auto max-w-[1160px]">
        <Button type="button" variant="secondary" onClick={() => navigate('/agenda')}>
          <ArrowLeft className="size-4" />
          Revenir à l’agenda
        </Button>
      </div>
    )
  }

  const nextToReschedule =
    activeClosure.items.find((item) => !item.rescheduledDateDisplay) ?? activeClosure.items[0]

  const handleBulkReschedule = (): void => {
    if (!canReschedule || !nextToReschedule) return
    openAppointmentDrawer({
      patientName: nextToReschedule.patientName,
      phone: nextToReschedule.phone,
      closureId: activeClosure.id,
      closureItemId: nextToReschedule.id,
      subtitleHint: `Reprogrammation suite à la fermeture (${activeClosure.startDisplay} – ${activeClosure.endDisplay}).`
    })
  }

  const handleCreateClosure = (e: FormEvent): void => {
    e.preventDefault()
    const startIso = parseManualDateToIso(startManual)
    const endIso = parseManualDateToIso(endManual)
    if (!startIso || !endIso || endIso < startIso) {
      setFormError('Vérifiez les dates de début et de fin au format JJ/MM/AAAA.')
      return
    }
    addClosurePeriod({
      title: closureTitle,
      startDateIso: startIso,
      endDateIso: endIso,
      reopenDisplay
    })
    setFormError(undefined)
    setStartManual('')
    setEndManual('')
    setReopenDisplay('')
    setNewClosureOpen(false)
  }

  const pendingCount = activeClosure.items.filter((i) => !i.rescheduledDateDisplay).length

  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Fermeture exceptionnelle
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Du {activeClosure.startDisplay} au {activeClosure.endDisplay} ·{' '}
            {activeClosure.reopenDisplay}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!canReschedule && (
            <StatusPill tone="neutral">
              <Lock className="size-3.5" aria-hidden="true" />
              Lecture seule
            </StatusPill>
          )}
          {canPublishClosure && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setNewClosureOpen(true)}
            >
              <CalendarPlus className="size-4" />
              Déclarer un congé
            </Button>
          )}
          {canReschedule && nextToReschedule && (
            <Button type="button" onClick={handleBulkReschedule} className="min-w-[164px]">
              Reprogrammer
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={() => navigate('/agenda')}>
            <ArrowLeft className="size-4" />
            Agenda
          </Button>
        </div>
      </div>

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <h2 className="text-[20px] font-bold leading-[28px] text-ink">
          {pendingCount} rendez-vous à reprogrammer
        </h2>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Patient</th>
                <th className="py-3 pr-4">Date initiale</th>
                <th className="py-3">Suite</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {activeClosure.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-4 pr-4 font-semibold text-ink">{item.patientName}</td>
                  <td className="py-4 pr-4 text-ink tabular-nums">{item.initialDateDisplay}</td>
                  <td className="py-4">
                    {item.rescheduledDateDisplay ? (
                      <span className="font-semibold text-deep">
                        Reprogrammé · {item.rescheduledDateDisplay}
                        {item.rescheduledTime ? ` à ${item.rescheduledTime}` : ''}
                      </span>
                    ) : !canReschedule ? (
                      <span className="text-[13px] text-muted">
                        {item.notified ? 'Appel consigné' : 'À prévenir'}
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          onClick={() => notifyClosurePatient(activeClosure.id, item.id)}
                          className="cursor-pointer font-semibold text-deep hover:underline"
                        >
                          {item.notified ? 'Appelé' : 'Prévenir'}
                        </button>
                        {item.notified && (
                          <button
                            type="button"
                            onClick={() =>
                              openAppointmentDrawer({
                                patientName: item.patientName,
                                phone: item.phone,
                                closureId: activeClosure.id,
                                closureItemId: item.id,
                                subtitleHint:
                                  'Reprogrammation manuelle après appel au patient.'
                              })
                            }
                            className="cursor-pointer text-[13px] font-semibold text-ink hover:text-deep hover:underline"
                          >
                            Fixer manuellement
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* D9b confirmation card after clicking Prévenir */}
      {lastClosureCallPatient && (
        <div className="flex max-w-[520px] flex-col gap-1 rounded-[20px] bg-tint px-6 py-5">
          <h3 className="text-[18px] font-bold leading-[24px] text-deep">
            Appel consigné · {lastClosureCallPatient}
          </h3>
          <p className="text-[14px] text-muted">
            Le rendez-vous d’origine reste à reprogrammer manuellement.
          </p>
        </div>
      )}

      <ModalDialog open={newClosureOpen} onClose={() => setNewClosureOpen(false)}>
        <form id="d9-closure-form" onSubmit={handleCreateClosure} className="flex flex-col gap-4 p-6">
          <div>
            <h2 className="text-[20px] font-bold leading-[28px] text-ink">
              Déclarer une fermeture exceptionnelle
            </h2>
            <p className="mt-1 text-[14px] text-muted">
              Les rendez-vous sur cette plage seront listés pour reprogrammation manuelle.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="cl-title" className="text-[14px] font-semibold text-ink">
              Intitulé
            </label>
            <input
              id="cl-title"
              type="text"
              required
              value={closureTitle}
              onChange={(e) => setClosureTitle(e.target.value)}
              className="h-[44px] rounded-[8px] border border-border bg-app px-3 text-[15px] text-ink outline-none focus:border-2 focus:border-deep focus:bg-card"
            />
          </div>
          <DatePicker
            label="Date de début (saisie manuelle)"
            value={startManual}
            onChange={setStartManual}
            allowCalendarPicker
          />
          <DatePicker
            label="Date de fin (saisie manuelle)"
            value={endManual}
            onChange={setEndManual}
            allowCalendarPicker
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="cl-reopen" className="text-[14px] font-semibold text-ink">
              Mention de reprise
            </label>
            <input
              id="cl-reopen"
              type="text"
              value={reopenDisplay}
              onChange={(e) => setReopenDisplay(e.target.value)}
              placeholder="Reprise le samedi 05/12 à 08:00"
              className="h-[44px] rounded-[8px] border border-border bg-app px-3 text-[15px] text-ink outline-none focus:border-2 focus:border-deep focus:bg-card"
            />
          </div>
          {formError && (
            <p role="alert" className="text-[13px] font-medium text-red-text">
              {formError}
            </p>
          )}
          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <Button type="button" variant="secondary" onClick={() => setNewClosureOpen(false)}>
              Annuler
            </Button>
            <Button type="submit">Enregistrer la fermeture</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}
