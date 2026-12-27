import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Lock } from 'lucide-react'
import { Button } from '../../components/Button'
import { StatusPill } from '../../components/StatusPill'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { isAssistantReadOnly } from '../../lib/permissions'
import type { TreatmentSessionItem } from '../../types/clinic'

function getSessionStatusDisplay(status: TreatmentSessionItem['status']): {
  label: string
  toneClass: string
} {
  switch (status) {
    case 'COMPLETED':
      return { label: 'Terminé', toneClass: 'text-deep font-semibold' }
    case 'ARRIVED':
      return { label: 'Arrivé', toneClass: 'text-deep font-semibold' }
    case 'BOOKED':
      return { label: 'Confirmé', toneClass: 'text-deep font-semibold' }
    case 'PENDING_MANUAL':
    default:
      return { label: '—', toneClass: 'text-muted' }
  }
}

export function AppointmentPlansPage(): React.JSX.Element {
  const { planId } = useParams<{ planId: string }>()
  const { persona } = useAuth()
  const { sessionPlans, openAppointmentDrawer } = useClinicStore()
  const navigate = useNavigate()

  const activePlan =
    sessionPlans.find((p) => p.id === planId) ?? sessionPlans[0]

  const readOnlyAssistant = persona.role === 'ASSISTANT' && isAssistantReadOnly()
  const canScheduleNext = persona.role !== 'ASSISTANT' && !readOnlyAssistant

  if (!activePlan) {
    return (
      <div className="mx-auto max-w-[1160px]">
        <Button type="button" variant="secondary" onClick={() => navigate('/agenda')}>
          <ArrowLeft className="size-4" />
          Revenir à l’agenda
        </Button>
      </div>
    )
  }

  const nextManualSession = activePlan.sessions.find((s) => s.status === 'PENDING_MANUAL')

  const handleScheduleNext = (): void => {
    if (!canScheduleNext || !nextManualSession) return
    openAppointmentDrawer({
      patientName: activePlan.patientName,
      phone: activePlan.phone,
      planId: activePlan.id,
      sessionId: nextManualSession.id,
      planLabel: `${activePlan.treatmentTitle} · séance ${nextManualSession.sessionNumber}/${activePlan.totalSessions}`,
      subtitleHint: `Plan de séances · Saisissez manuellement la date de la séance ${nextManualSession.sessionNumber}.`
    })
  }

  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Plan de séances
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            {activePlan.patientName} · {activePlan.treatmentTitle} · {activePlan.totalSessions}{' '}
            séances
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!canScheduleNext && (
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

      {sessionPlans.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {sessionPlans.map((plan) => {
            const isSelected = plan.id === activePlan.id
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => navigate(`/agenda/plans/${plan.id}`)}
                className={[
                  'cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition',
                  isSelected
                    ? 'bg-mint text-deep'
                    : 'border border-border bg-card text-ink hover:bg-tint'
                ].join(' ')}
              >
                {plan.patientName} · {plan.treatmentTitle}
              </button>
            )
          })}
        </div>
      )}

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <h2 className="text-[20px] font-bold leading-[28px] text-ink">Progression du plan</h2>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Séance</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {activePlan.sessions.map((session) => {
                const statusMeta = getSessionStatusDisplay(session.status)
                return (
                  <tr key={session.id}>
                    <td className="py-4 pr-4 font-semibold text-ink">{session.label}</td>
                    <td
                      className={[
                        'py-4 pr-4 tabular-nums',
                        session.status === 'PENDING_MANUAL' ? 'text-muted' : 'text-ink'
                      ].join(' ')}
                    >
                      {session.dateDisplay}
                    </td>
                    <td className={`py-4 ${statusMeta.toneClass}`}>{statusMeta.label}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {canScheduleNext && nextManualSession && (
        <div>
          <Button type="button" onClick={handleScheduleNext} className="min-w-[200px]">
            Fixer la prochaine date
          </Button>
        </div>
      )}
    </div>
  )
}
