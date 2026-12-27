import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../../components/Button'
import { NoPermission } from '../../components/ContentStates'
import { RadioGroup } from '../../components/SelectionControls'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { isAssistantReadOnly } from '../../lib/permissions'
import type { CancellationReason } from '../../types/clinic'
import { formatIsoToManual } from './calendarUtils'
import { useUpdateAppointmentStatusMutation } from './useAppointmentQueries'

export function AppointmentCancelPage(): React.JSX.Element {
  const { id } = useParams<{ id: string }>()
  const { persona } = useAuth()
  const { appointments, cancelAppointment } = useClinicStore()
  const navigate = useNavigate()
  const statusMutation = useUpdateAppointmentStatusMutation()

  const [reason, setReason] = useState<CancellationReason>('PATIENT')
  const [otherNote, setOtherNote] = useState('')

  const readOnlyAssistant = persona.role === 'ASSISTANT' && isAssistantReadOnly()
  if (persona.role === 'ASSISTANT' || readOnlyAssistant) {
    return (
      <NoPermission description="L’annulation d’un rendez-vous est réservée au Dentiste, à l’Informaticienne et à la Réceptionniste." />
    )
  }

  const appointment =
    appointments.find((a) => a.id === id) ??
    appointments.find((a) => a.id === 'apt-jeu26-hocine') ??
    appointments[0]

  if (!appointment) {
    return (
      <div className="mx-auto max-w-[900px]">
        <Button type="button" variant="secondary" onClick={() => navigate('/agenda')}>
          <ArrowLeft className="size-4" />
          Revenir à l’agenda
        </Button>
      </div>
    )
  }

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault()
    cancelAppointment({
      appointmentId: appointment.id,
      reason,
      note: reason === 'OTHER' ? otherNote.trim() : undefined,
      actorName: persona.fullName
    })
    statusMutation.mutate({ appointmentId: appointment.id, status: 'CANCELLED' })
    navigate('/agenda')
  }

  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Annuler un rendez-vous
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            {appointment.patientName} · {formatIsoToManual(appointment.dateIso)} à{' '}
            {appointment.time}
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={() => navigate(`/agenda/appointment/${appointment.id}`)}
        >
          <ArrowLeft className="size-4" />
          Retour à la fiche
        </Button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex max-w-[600px] flex-col gap-5 rounded-[24px] bg-card p-6 shadow-soft"
      >
        <h2 className="text-[20px] font-bold leading-[28px] text-ink">
          Pourquoi ce rendez-vous est-il annulé ?
        </h2>

        <RadioGroup
          name="cancellation-reason"
          value={reason}
          onChange={(val) => setReason(val as CancellationReason)}
          options={[
            { value: 'PATIENT', label: 'Le patient a annulé' },
            { value: 'CLINIC', label: 'Le cabinet a annulé' },
            { value: 'OTHER', label: 'Autre motif' }
          ]}
        />

        {reason === 'OTHER' && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="cancel-note" className="text-[14px] font-semibold text-ink">
              Précision (optionnel)
            </label>
            <input
              id="cancel-note"
              type="text"
              value={otherNote}
              onChange={(e) => setOtherNote(e.target.value)}
              placeholder="Préciser le motif…"
              className="h-[44px] rounded-[8px] border border-border bg-app px-3 text-[15px] text-ink outline-none placeholder:text-muted focus:border-2 focus:border-deep focus:bg-card"
            />
          </div>
        )}

        <p className="text-[14px] text-muted">
          Vous pourrez reprogrammer le rendez-vous manuellement.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="submit" className="min-w-[200px]">
            Confirmer l’annulation
          </Button>
        </div>
      </form>
    </div>
  )
}
