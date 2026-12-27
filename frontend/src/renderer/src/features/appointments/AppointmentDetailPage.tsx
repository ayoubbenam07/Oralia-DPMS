import { useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, CalendarClock, Lock } from 'lucide-react'
import { Button } from '../../components/Button'
import { StatusPill } from '../../components/StatusPill'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { isAssistantReadOnly } from '../../lib/permissions'
import type { AppointmentStatus } from '../../types/clinic'
import { formatIsoLongFr } from './calendarUtils'
import { useUpdateAppointmentStatusMutation } from './useAppointmentQueries'

const STATUS_STEPS: Array<{ status: AppointmentStatus; label: string }> = [
  { status: 'BOOKED', label: 'Prévu' },
  { status: 'CONFIRMED', label: 'Confirmé' },
  { status: 'ARRIVED', label: 'Arrivé' },
  { status: 'COMPLETED', label: 'Terminé' }
]

export function AppointmentDetailPage(): React.JSX.Element {
  const { id } = useParams<{ id: string }>()
  const { persona } = useAuth()
  const {
    appointments,
    checkInAppointment,
    updateAppointmentStatus,
    showToast
  } = useClinicStore()
  const navigate = useNavigate()
  const statusMutation = useUpdateAppointmentStatusMutation()

  const appointment =
    appointments.find((a) => a.id === id) ??
    appointments.find((a) => a.id === 'apt-jeu26-hocine') ??
    appointments[0]

  const isAssistant = persona.role === 'ASSISTANT'
  const readOnlyAssistant = isAssistant && isAssistantReadOnly()
  const canMutate = !readOnlyAssistant && persona.role !== 'ASSISTANT'
  const isDentistOrAssistant = persona.role === 'DENTIST' || persona.role === 'ASSISTANT'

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

  const handleStatusChange = (nextStatus: AppointmentStatus): void => {
    if (!canMutate || appointment.status === 'CANCELLED') return
    updateAppointmentStatus(appointment.id, nextStatus, persona.fullName)
    if (nextStatus === 'ARRIVED') {
      statusMutation.mutate({ appointmentId: appointment.id, status: 'CHECKED_IN' })
    } else if (nextStatus === 'COMPLETED') {
      statusMutation.mutate({ appointmentId: appointment.id, status: 'COMPLETED' })
    }
  }

  const handleCheckIn = (): void => {
    if (!canMutate) return
    checkInAppointment(appointment.id, persona.fullName)
    statusMutation.mutate({ appointmentId: appointment.id, status: 'CHECKED_IN' })
    showToast(`${appointment.patientName} ajouté(e) à la file d’attente.`)
    navigate('/queue')
  }

  const dateFormatted = formatIsoLongFr(appointment.dateIso)
  const typeSummary =
    appointment.isNewPatient && !appointment.reason.includes('Nouveau patient')
      ? `${appointment.reason} · Nouveau patient`
      : appointment.reason

  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Fiche rendez-vous
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            {dateFormatted} · {appointment.time}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {readOnlyAssistant && (
            <StatusPill tone="neutral">
              <Lock className="size-3.5" aria-hidden="true" />
              Lecture seule
            </StatusPill>
          )}
          <Button type="button" variant="secondary" onClick={() => navigate('/agenda')}>
            <ArrowLeft className="size-4" />
            Revenir à l’agenda
          </Button>
        </div>
      </div>

      <section className="flex max-w-[780px] flex-col gap-6 rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-[24px] font-bold leading-[32px] text-ink">
              {appointment.patientName}
            </h2>
            <p className="mt-1 text-[15px] text-muted">{typeSummary}</p>
          </div>
          {appointment.status === 'CANCELLED' && (
            <StatusPill tone="rose">Rendez-vous annulé</StatusPill>
          )}
        </div>

        {appointment.medicalAlert && (
          <div className="flex items-center gap-2.5 rounded-[14px] bg-rose px-4 py-3 text-[14px] font-semibold text-red-text">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
            <span>
              {isDentistOrAssistant
                ? appointment.medicalAlert
                : 'Vigilance médicale signalée sur le dossier'}
            </span>
          </div>
        )}

        {/* 4-step status pills */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STATUS_STEPS.map((step) => {
            const isActive = appointment.status === step.status
            return (
              <button
                key={step.status}
                type="button"
                disabled={!canMutate || appointment.status === 'CANCELLED'}
                onClick={() => handleStatusChange(step.status)}
                className={[
                  'flex h-[44px] items-center justify-start rounded-[12px] px-4 text-[14px] transition',
                  isActive
                    ? 'bg-mint font-bold text-deep'
                    : 'bg-app font-medium text-ink hover:bg-tint',
                  !canMutate || appointment.status === 'CANCELLED'
                    ? 'cursor-default'
                    : 'cursor-pointer'
                ].join(' ')}
              >
                {step.label}
              </button>
            )
          })}
        </div>

        <p className="text-[13px] font-medium text-muted">
          {appointment.confirmedBy && appointment.confirmedAtLabel
            ? `Confirmé par ${appointment.confirmedBy} · ${appointment.confirmedAtLabel}`
            : `Téléphone patient · ${appointment.phone}`}
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          {canMutate &&
            appointment.status !== 'ARRIVED' &&
            appointment.status !== 'COMPLETED' &&
            appointment.status !== 'CANCELLED' && (
              <Button type="button" onClick={handleCheckIn} className="min-w-[184px]">
                Enregistrer l’arrivée
              </Button>
            )}

          {appointment.planId && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate(`/agenda/plans/${appointment.planId}`)}
            >
              <CalendarClock className="size-4" />
              Plan de séances
            </Button>
          )}

          {canMutate &&
            appointment.status !== 'COMPLETED' &&
            appointment.status !== 'CANCELLED' && (
              <button
                type="button"
                onClick={() => navigate(`/agenda/appointment/${appointment.id}/cancel`)}
                className="cursor-pointer text-[14px] font-semibold text-red-text hover:underline"
              >
                Annuler le rendez-vous
              </button>
            )}
        </div>
      </section>
    </div>
  )
}
