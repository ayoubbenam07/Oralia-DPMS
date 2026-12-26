import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, AlertTriangle, Clock, Monitor, WifiOff } from 'lucide-react'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { StatusPill } from '../../components/StatusPill'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'

interface QueuePageProps {
  presetMode?: 'c1b' | 'offline'
}

export function QueuePage({ presetMode }: QueuePageProps): React.JSX.Element {
  const { persona } = useAuth()
  const {
    queue,
    chairsideSession,
    lastCompletedPatientName,
    isOffline,
    setOffline,
    setChairAvailableState,
    openDrawer,
    openModal,
    sendPatientToChair
  } = useClinicStore()
  const navigate = useNavigate()

  useEffect(() => {
    if (presetMode === 'c1b') {
      setChairAvailableState()
      setOffline(false)
    } else if (presetMode === 'offline') {
      setOffline(true)
    }
  }, [presetMode, setChairAvailableState, setOffline])

  const canManageQueue = persona.role === 'DENTIST' || persona.role === 'RECEPTIONIST'
  const canMoveToChair = persona.role !== 'INFORMATICIENNE'

  const handleMoveToChair = (patientId: string): void => {
    sendPatientToChair(patientId)
    navigate('/b5')
  }

  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            File d’attente
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Mercredi 25 novembre 2026 · Ordre de passage au cabinet
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {canManageQueue && (
            <>
              <button
                type="button"
                onClick={() => openDrawer('emergency')}
                className="cursor-pointer text-[15px] font-bold leading-[22px] text-deep hover:underline"
              >
                Insérer une urgence
              </button>
              <Button type="button" onClick={() => openDrawer('arrival')} className="min-w-[216px]">
                Enregistrer une arrivée
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Ordre de passage */}
        <section className="rounded-[24px] bg-card p-6 shadow-soft lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-[20px] font-bold leading-[28px] text-ink">Salle d’attente</h2>
                <StatusPill tone="teal">{queue.length} en attente</StatusPill>
              </div>
              <p className="mt-1 text-[13px] font-medium leading-[18px] text-muted">
                Tri : nouveaux patients en premier
              </p>
            </div>

            {isOffline && (
              <StatusPill tone="amber">
                <WifiOff className="mr-1.5 size-3.5" />
                Oralia hors ligne · la file reste disponible
              </StatusPill>
            )}
          </div>

          <div className="mt-5 divide-y divide-border">
            {queue.length === 0 ? (
              <EmptyState
                variant="empty"
                title="Aucun patient en attente"
                description="Les prochaines arrivées apparaîtront dans cette liste."
                className="shadow-none"
              />
            ) : (
              queue.map((patient, index) => (
                <div
                  key={patient.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="flex min-w-[200px] flex-1 items-center gap-4">
                    <span className="w-4 text-[14px] font-semibold text-muted">{index + 1}</span>
                    <div className="min-w-0">
                      <div className="text-[16px] font-semibold leading-[24px] text-ink">
                        {patient.fullName}
                      </div>
                      <div className="text-[13px] font-medium leading-[18px] text-muted">
                        {patient.reason}
                      </div>
                    </div>
                    {patient.isNewPatient && <StatusPill tone="violet">Nouveau</StatusPill>}
                  </div>

                  <div className="flex items-center gap-5">
                    <StatusPill tone={patient.status === 'LEFT' ? 'amber' : 'teal'}>
                      {patient.status === 'LEFT' ? 'Sorti' : 'En salle d’attente'}
                    </StatusPill>

                    <span className="w-[74px] text-right text-[14px] font-semibold text-muted">
                      {patient.waitLabel}
                    </span>

                    {canMoveToChair && (
                      <div className="w-[126px] text-right">
                        {patient.status === 'LEFT' ? (
                          canManageQueue ? (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              fullWidth
                              onClick={() => openDrawer('recall', patient.id)}
                            >
                              Rappeler
                            </Button>
                          ) : null
                        ) : (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            fullWidth
                            onClick={() => handleMoveToChair(patient.id)}
                          >
                            Au fauteuil
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-[13px] text-muted">
            <span>Ordre modifié par Yasmine Haddad à 10:41</span>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openModal('suspended-treatment')}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-red-text hover:underline"
              >
                <AlertTriangle className="size-3.5" />
                Cas suspendu (C4)
              </button>
              <button
                type="button"
                onClick={() => navigate('/queue/c6')}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-deep hover:underline"
              >
                <Monitor className="size-3.5" />
                Écran salle (C6)
              </button>
              <button
                type="button"
                onClick={() => navigate('/queue/c7')}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-deep hover:underline"
              >
                <Activity className="size-3.5" />
                Analyse (C7)
              </button>
            </div>
          </div>
        </section>

        {/* Right: Séance en cours OR Fauteuil disponible (C1b) */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          {chairsideSession ? (
            <div
              onClick={() => {
                if (persona.role === 'DENTIST' || persona.role === 'ASSISTANT') {
                  navigate('/b5')
                }
              }}
              onKeyDown={(e) => {
                if (
                  (persona.role === 'DENTIST' || persona.role === 'ASSISTANT') &&
                  (e.key === 'Enter' || e.key === ' ')
                ) {
                  e.preventDefault()
                  navigate('/b5')
                }
              }}
              role={
                persona.role === 'DENTIST' || persona.role === 'ASSISTANT' ? 'button' : undefined
              }
              tabIndex={persona.role === 'DENTIST' || persona.role === 'ASSISTANT' ? 0 : undefined}
              className={[
                'rounded-[24px] bg-card p-6 shadow-soft',
                persona.role === 'DENTIST' || persona.role === 'ASSISTANT'
                  ? 'cursor-pointer transition hover:ring-2 hover:ring-deep/20'
                  : ''
              ].join(' ')}
            >
              <div className="flex items-center gap-2 text-ink">
                <Clock className="size-5 text-muted" />
                <h2 className="text-[20px] font-bold leading-[28px]">Séance en cours</h2>
              </div>

              <div className="mt-5">
                <div className="text-[24px] font-bold leading-[32px] text-ink">
                  {chairsideSession.patientName}
                </div>
                {chairsideSession.medicalAlert && (
                  <div className="mt-1.5 flex items-center gap-2 text-[13px] font-semibold text-red-text">
                    <span className="size-2 rounded-full bg-danger" />
                    <span>Patient à risque</span>
                  </div>
                )}
              </div>

              <div className="mt-5">
                <div className="text-[30px] font-bold leading-[38px] text-ink tabular-nums">
                  {String(chairsideSession.elapsedMinutes).padStart(2, '0')} /{' '}
                  {chairsideSession.plannedMinutes} min
                </div>
                <div className="mt-2.5 h-[7px] w-full overflow-hidden rounded-full bg-tint">
                  <div
                    className="h-full rounded-full bg-action"
                    style={{
                      width: `${Math.min(
                        Math.round(
                          (chairsideSession.elapsedMinutes / chairsideSession.plannedMinutes) * 100
                        ),
                        100
                      )}%`
                    }}
                  />
                </div>
              </div>

              <p className="mt-5 text-[13px] font-medium leading-[18px] text-muted">
                {chairsideSession.treatmentTitle}
              </p>
            </div>
          ) : (
            <div className="rounded-[24px] bg-card p-6 shadow-soft">
              <h2 className="text-[22px] font-bold leading-[30px] text-ink">Fauteuil disponible</h2>
              <p className="mt-3 text-[14px] font-medium text-muted">
                {lastCompletedPatientName ?? 'Rachid Kaci'} · Terminé
              </p>
              <p className="mt-5 text-[15px] font-bold leading-[22px] text-deep">
                L’arrivée de {queue[0]?.fullName.split(' ')[0] ?? 'Nadia'} est enregistrée.
              </p>
              <p className="mt-2 text-[13px] leading-[18px] text-muted">
                Elle est la première patiente en attente.
              </p>
            </div>
          )}

          <p className="px-1 text-[13px] leading-[18px] text-muted">
            Données partagées avec Oralia : jeton, patients devant, attente, appel.
          </p>
        </div>
      </div>
    </div>
  )
}
