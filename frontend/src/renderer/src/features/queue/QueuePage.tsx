import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Clock,
  FileCheck2,
  LogOut,
  Monitor,
  WifiOff
} from 'lucide-react'
import { Button } from '../../components/Button'
import { ErrorState } from '../../components/ContentStates'
import { EmptyState } from '../../components/EmptyState'
import { Skeleton } from '../../components/Skeleton'
import { StatusPill } from '../../components/StatusPill'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { isAssistantReadOnly } from '../../lib/permissions'
import {
  useQueueStatusMutation,
  useReorderQueueMutation,
  useStepOutMutation,
  useTodayQueueQuery
} from './useQueueQueries'

interface QueuePageProps {
  presetMode?: 'c1b' | 'offline' | 'loading' | 'error' | 'empty'
}

export function QueuePage({ presetMode }: QueuePageProps): React.JSX.Element {
  const { persona } = useAuth()
  const {
    queue,
    queueAuditTrail,
    chairsideSession,
    lastCompletedPatientName,
    isOffline,
    setOffline,
    setChairAvailableState,
    openDrawer,
    openModal,
    reorderQueue,
    stepOutPatient,
    sendPatientToChair,
    showToast
  } = useClinicStore()
  const navigate = useNavigate()

  const todayQueueQuery = useTodayQueueQuery()
  const reorderMutation = useReorderQueueMutation()
  const stepOutMutation = useStepOutMutation()
  const statusMutation = useQueueStatusMutation()

  const [retriedPresetError, setRetriedPresetError] = useState(false)

  useEffect(() => {
    if (presetMode === 'c1b') {
      setChairAvailableState()
      setOffline(false)
    } else if (presetMode === 'offline') {
      setOffline(true)
    }
  }, [presetMode, setChairAvailableState, setOffline])

  const isDentist = persona.role === 'DENTIST'
  const isReceptionist = persona.role === 'RECEPTIONIST'
  const isInformaticienne = persona.role === 'INFORMATICIENNE'
  const isAssistant = persona.role === 'ASSISTANT'
  const assistantReadOnly = isAssistant && isAssistantReadOnly()

  const canManageQueue = isDentist || isReceptionist
  const canCheckIn = isDentist || isReceptionist || isInformaticienne
  const canMoveToChair = isDentist || isReceptionist || (isAssistant && !assistantReadOnly)
  const canOpenChairside = isDentist || isAssistant

  const displayedQueue = presetMode === 'empty' ? [] : queue
  const showLoading = presetMode === 'loading' || todayQueueQuery.isPending
  const showError = (presetMode === 'error' && !retriedPresetError) || todayQueueQuery.isError

  const handleMoveToChair = (patientId: string, patientName: string): void => {
    sendPatientToChair(patientId, persona.fullName)
    statusMutation.mutate({ queueItemId: patientId, status: 'IN_CHAIR' })
    if (canOpenChairside) {
      navigate('/b5')
    } else {
      showToast(`${patientName} installé(e) au fauteuil.`)
    }
  }

  const handleReorder = (fromIdx: number, toIdx: number): void => {
    reorderQueue(fromIdx, toIdx, persona.fullName)
    const reordered = [...queue]
    const [moved] = reordered.splice(fromIdx, 1)
    if (!moved) return
    reordered.splice(toIdx, 0, moved)
    reorderMutation.mutate({
      items: reordered.map((item, idx) => ({ id: item.id, queuePosition: idx + 1 }))
    })
  }

  const handleStepOut = (patientId: string): void => {
    stepOutPatient(patientId, persona.fullName)
    stepOutMutation.mutate(patientId)
  }

  const firstWaiting = displayedQueue.find((item) => item.status !== 'LEFT') ?? displayedQueue[0]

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
            <button
              type="button"
              onClick={() => openDrawer('emergency')}
              className="cursor-pointer text-[15px] font-bold leading-[22px] text-deep hover:underline"
            >
              Insérer une urgence
            </button>
          )}
          {canCheckIn && (
            <Button type="button" onClick={() => openDrawer('arrival')} className="min-w-[216px]">
              Enregistrer une arrivée
            </Button>
          )}
          {isAssistant && (
            <StatusPill tone="neutral">
              {assistantReadOnly ? 'Préparation fauteuil · Lecture seule' : 'Préparation fauteuil'}
            </StatusPill>
          )}
        </div>
      </div>

      {/* Role guidance banner for Informaticienne */}
      {isInformaticienne && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-border bg-tint/60 px-4 py-3 text-[13px] font-medium text-ink">
          <span>
            Vue dossiers & arrivées ({persona.pcStation}) · L’ordre de passage et l’appel au
            fauteuil restent gérés par l’accueil et le Dentiste.
          </span>
          <button
            type="button"
            onClick={() => navigate('/queue/c4a')}
            className="cursor-pointer font-bold text-deep hover:underline"
          >
            Vérifier dossier suspendu ›
          </button>
        </div>
      )}

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Ordre de passage */}
        <section className="rounded-[24px] bg-card p-6 shadow-soft lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-[20px] font-bold leading-[28px] text-ink">Salle d’attente</h2>
                <StatusPill tone="teal">{displayedQueue.length} en attente</StatusPill>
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

          <div className="mt-5">
            {showLoading ? (
              <div className="flex flex-col gap-3 py-2" aria-busy="true">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-b-0"
                  >
                    <Skeleton lines={2} />
                    <div className="h-8 w-24 rounded-[10px] bg-app motion-safe:animate-pulse" />
                  </div>
                ))}
              </div>
            ) : showError ? (
              <ErrorState
                title="Impossible de charger la file d’attente"
                description="La connexion avec le poste local a échoué. Réessayez pour actualiser l’ordre de passage."
                onRetry={() => {
                  setRetriedPresetError(true)
                  void todayQueueQuery.refetch()
                }}
                className="shadow-none"
              />
            ) : displayedQueue.length === 0 ? (
              <EmptyState
                variant="empty"
                title="Aucun patient en attente"
                description="Les prochaines arrivées apparaîtront dans cette liste."
                action={
                  canCheckIn ? (
                    <Button type="button" size="sm" onClick={() => openDrawer('arrival')}>
                      Enregistrer une arrivée
                    </Button>
                  ) : undefined
                }
                className="shadow-none"
              />
            ) : (
              <div className="divide-y divide-border">
                {displayedQueue.map((patient, index) => {
                  const statusTone =
                    patient.status === 'LEFT'
                      ? 'amber'
                      : patient.status === 'CALLED_BACK'
                        ? 'violet'
                        : 'teal'
                  const statusLabel =
                    patient.status === 'LEFT'
                      ? 'Sorti'
                      : patient.status === 'CALLED_BACK'
                        ? 'Rappelé'
                        : 'En salle d’attente'

                  return (
                    <div
                      key={patient.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                    >
                      <div className="flex min-w-[200px] flex-1 items-center gap-4">
                        <span className="w-4 text-[14px] font-semibold text-muted">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[16px] font-semibold leading-[24px] text-ink">
                            {patient.fullName}
                          </div>
                          <div className="text-[13px] font-medium leading-[18px] text-muted">
                            {patient.reason}
                          </div>
                        </div>
                        {patient.isEmergency && <StatusPill tone="rose">Urgence</StatusPill>}
                        {patient.isNewPatient && <StatusPill tone="violet">Nouveau</StatusPill>}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                        <StatusPill tone={statusTone}>{statusLabel}</StatusPill>

                        <span className="w-[74px] text-right text-[14px] font-semibold text-muted">
                          {patient.waitLabel}
                        </span>

                        {canManageQueue && (
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => handleReorder(index, index - 1)}
                              title="Monter dans la file"
                              aria-label={`Monter ${patient.fullName}`}
                              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-muted transition hover:bg-app hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ArrowUp className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={index === displayedQueue.length - 1}
                              onClick={() => handleReorder(index, index + 1)}
                              title="Descendre dans la file"
                              aria-label={`Descendre ${patient.fullName}`}
                              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-muted transition hover:bg-app hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ArrowDown className="size-3.5" />
                            </button>
                            {patient.status !== 'LEFT' && (
                              <button
                                type="button"
                                onClick={() => handleStepOut(patient.id)}
                                title="Déclarer sorti temporairement"
                                aria-label={`Déclarer ${patient.fullName} sorti`}
                                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-muted transition hover:bg-amber hover:text-amber-text"
                              >
                                <LogOut className="size-3.5" />
                              </button>
                            )}
                          </div>
                        )}

                        {canMoveToChair ? (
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
                                onClick={() => handleMoveToChair(patient.id, patient.fullName)}
                              >
                                Au fauteuil
                              </Button>
                            )}
                          </div>
                        ) : isInformaticienne ? (
                          <div className="w-[126px] text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              fullWidth
                              onClick={() => navigate('/queue/c4a')}
                            >
                              <FileCheck2 className="size-3.5" />
                              Dossier
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-[13px] text-muted">
            <span>
              Ordre modifié par {queueAuditTrail.modifiedBy} à {queueAuditTrail.modifiedAt}
            </span>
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
                if (canOpenChairside) {
                  navigate('/b5')
                }
              }}
              onKeyDown={(e) => {
                if (canOpenChairside && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  navigate('/b5')
                }
              }}
              role={canOpenChairside ? 'button' : undefined}
              tabIndex={canOpenChairside ? 0 : undefined}
              className={[
                'rounded-[24px] bg-card p-6 shadow-soft',
                canOpenChairside ? 'cursor-pointer transition hover:ring-2 hover:ring-deep/20' : ''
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
              {firstWaiting ? (
                <>
                  <p className="mt-5 text-[15px] font-bold leading-[22px] text-deep">
                    L’arrivée de {firstWaiting.fullName.split(' ')[0]} est enregistrée.
                  </p>
                  <p className="mt-2 text-[13px] leading-[18px] text-muted">
                    {firstWaiting.fullName.startsWith('Nadia')
                      ? 'Elle est la première patiente en attente.'
                      : 'Premier patient en attente.'}
                  </p>
                  {canOpenChairside && !assistantReadOnly && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="mt-4"
                      onClick={() => handleMoveToChair(firstWaiting.id, firstWaiting.fullName)}
                    >
                      Appeler {firstWaiting.fullName.split(' ')[0]} au fauteuil
                    </Button>
                  )}
                </>
              ) : (
                <p className="mt-5 text-[14px] font-medium text-muted">
                  Aucun patient en salle d’attente pour le moment.
                </p>
              )}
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
