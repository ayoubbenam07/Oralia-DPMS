import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Lock, Phone, Plus } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { isAssistantReadOnly } from '../../lib/permissions'

export function AppointmentWaitlistPage(): React.JSX.Element {
  const { persona } = useAuth()
  const {
    waitlistRequests,
    recordWaitlistContact,
    addWaitlistRequest,
    openAppointmentDrawer
  } = useClinicStore()
  const navigate = useNavigate()

  const [addOpen, setAddOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newRequest, setNewRequest] = useState('Un rendez-vous plus tôt')

  const readOnlyAssistant = persona.role === 'ASSISTANT' && isAssistantReadOnly()
  const canMutate = persona.role !== 'ASSISTANT' && !readOnlyAssistant

  const handleAddSubmit = (e: FormEvent): void => {
    e.preventDefault()
    if (!newName.trim()) return
    addWaitlistRequest({
      patientName: newName,
      phone: newPhone,
      requestLabel: newRequest
    })
    setNewName('')
    setNewPhone('')
    setNewRequest('Un rendez-vous plus tôt')
    setAddOpen(false)
  }

  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Liste d’attente de rendez-vous
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Patients qui souhaitent être contactés si un rendez-vous est libéré.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!canMutate && (
            <StatusPill tone="neutral">
              <Lock className="size-3.5" aria-hidden="true" />
              Lecture seule
            </StatusPill>
          )}
          {canMutate && (
            <Button type="button" onClick={() => setAddOpen(true)}>
              <Plus className="size-4" />
              Ajouter une demande
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={() => navigate('/agenda')}>
            <ArrowLeft className="size-4" />
            Revenir à l’agenda
          </Button>
        </div>
      </div>

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <h2 className="text-[20px] font-bold leading-[28px] text-ink">Demandes en attente</h2>

        {waitlistRequests.length === 0 ? (
          <p className="mt-4 text-[14px] text-muted">
            Aucune demande en attente pour le moment.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border text-[13px] font-semibold text-muted">
                  <th className="py-3 pr-4">Patient</th>
                  <th className="py-3 pr-4">Demande</th>
                  <th className="py-3 pr-4">Dernier contact</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[15px]">
                {waitlistRequests.map((row) => (
                  <tr key={row.id}>
                    <td className="py-4 pr-4">
                      <div className="font-semibold text-ink">{row.patientName}</div>
                      <div className="text-[12px] text-muted tabular-nums">{row.phone}</div>
                    </td>
                    <td className="py-4 pr-4 text-ink">{row.requestLabel}</td>
                    <td className="py-4 pr-4 text-ink tabular-nums">
                      <span>{row.lastContactDate}</span>
                      {row.contactedToday && (
                        <span className="ml-2 inline-flex rounded-full bg-tint px-2 py-0.5 text-[11px] font-semibold text-deep">
                          Appelé
                        </span>
                      )}
                    </td>
                    <td className="py-4 text-right">
                      {canMutate ? (
                        <div className="inline-flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => recordWaitlistContact(row.id, persona.fullName)}
                            className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-deep hover:underline"
                          >
                            <Phone className="size-3.5" aria-hidden="true" />
                            <span>Appeler</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openAppointmentDrawer({
                                patientName: row.patientName,
                                phone: row.phone,
                                waitlistId: row.id,
                                subtitleHint:
                                  'Créneau libéré · Saisissez manuellement la date et l’heure.'
                              })
                            }
                            className="cursor-pointer font-semibold text-ink hover:text-deep hover:underline"
                          >
                            Fixer un RDV
                          </button>
                        </div>
                      ) : (
                        <span className="text-[13px] text-muted">Lecture seule</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ModalDialog open={addOpen} onClose={() => setAddOpen(false)}>
        <form id="d7-waitlist-form" onSubmit={handleAddSubmit} className="flex flex-col gap-4 p-6">
          <div>
            <h2 className="text-[20px] font-bold leading-[28px] text-ink">
              Ajouter à la liste d’attente RDV
            </h2>
            <p className="mt-1 text-[14px] text-muted">
              Enregistrez un patient souhaitant un rendez-vous plus tôt.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="wl-name" className="text-[14px] font-semibold text-ink">
              Patient
            </label>
            <input
              id="wl-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nom complet"
              className="h-[44px] rounded-[8px] border border-border bg-app px-3 text-[15px] text-ink outline-none focus:border-2 focus:border-deep focus:bg-card"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="wl-phone" className="text-[14px] font-semibold text-ink">
              Téléphone
            </label>
            <input
              id="wl-phone"
              type="text"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="06XX XX XX XX"
              className="h-[44px] rounded-[8px] border border-border bg-app px-3 text-[15px] text-ink outline-none focus:border-2 focus:border-deep focus:bg-card"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="wl-req" className="text-[14px] font-semibold text-ink">
              Demande
            </label>
            <input
              id="wl-req"
              type="text"
              required
              value={newRequest}
              onChange={(e) => setNewRequest(e.target.value)}
              className="h-[44px] rounded-[8px] border border-border bg-app px-3 text-[15px] text-ink outline-none focus:border-2 focus:border-deep focus:bg-card"
            />
          </div>
          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>
              Annuler
            </Button>
            <Button type="submit">Enregistrer</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}
