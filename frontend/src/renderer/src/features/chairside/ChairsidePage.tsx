import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Pause, Play, ShieldAlert } from 'lucide-react'
import { Button } from '../../components/Button'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'

export function ChairsidePage(): React.JSX.Element {
  const { chairsideSession } = useClinicStore()
  return <ChairsidePageInner key={chairsideSession?.patientId ?? 'empty'} />
}

function ChairsidePageInner(): React.JSX.Element {
  const { persona } = useAuth()
  const { chairsideSession, loadNadiaInChair, loadRachidInChair, finishChairsideAssistant } =
    useClinicStore()
  const navigate = useNavigate()

  const [elapsedSeconds, setElapsedSeconds] = useState<number>(
    () => (chairsideSession?.elapsedMinutes ?? 12) * 60
  )
  const [isRunning, setIsRunning] = useState<boolean>(false)

  useEffect(() => {
    if (!isRunning) return
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [isRunning])

  const handleFinishSession = (): void => {
    if (persona.role === 'ASSISTANT') {
      finishChairsideAssistant()
      navigate('/queue')
    } else {
      navigate('/fast-visit')
    }
  }

  if (!chairsideSession) {
    return (
      <div className="mx-auto flex max-w-[952px] flex-col gap-6">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] text-ink">Mode fauteuil</h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Aucune séance en cours au fauteuil
          </p>
        </div>

        <div className="flex flex-col items-start gap-5 rounded-[24px] bg-card p-8 shadow-soft">
          <div>
            <h2 className="text-[24px] font-bold leading-[32px] text-ink">Fauteuil disponible</h2>
            <p className="mt-1 text-[15px] text-muted">
              Appelez la prochaine patiente en salle d’attente ou reprenez la séance de
              démonstration.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="button" onClick={loadNadiaInChair}>
              Installer Nadia Mansouri
            </Button>
            <Button type="button" variant="secondary" onClick={loadRachidInChair}>
              Reprendre Rachid Kaci
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigate('/queue')}>
              <ArrowLeft className="size-4" />
              Retour à la file
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const displayMinutes = Math.floor(elapsedSeconds / 60)
  const paddedMinutes = String(displayMinutes).padStart(2, '0')
  const progressPct = Math.min(
    Math.round((displayMinutes / Math.max(chairsideSession.plannedMinutes, 1)) * 100),
    100
  )

  return (
    <div className="mx-auto flex max-w-[952px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Mode fauteuil
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Séance en cours au fauteuil
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={
              chairsideSession.patientId === 'q-nadia' ? loadRachidInChair : loadNadiaInChair
            }
            className="cursor-pointer rounded-[10px] border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-muted transition hover:text-ink"
          >
            {chairsideSession.patientId === 'q-nadia' ? 'Voir Rachid Kaci' : 'Voir Nadia Mansouri'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/queue')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-deep transition hover:bg-tint"
          >
            <ArrowLeft className="size-4" />
            File d’attente
          </button>
        </div>
      </div>

      <section className="flex flex-col rounded-[24px] bg-card p-8 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-[30px] font-bold leading-[38px] tracking-[-0.01em] text-ink">
              {chairsideSession.patientName}
            </h2>
            <p className="mt-1 text-[15px] font-normal leading-[22px] text-muted">
              {chairsideSession.subtitle}
            </p>
          </div>
        </div>

        {chairsideSession.medicalAlert && (
          <div
            className={[
              'mt-5 flex items-center gap-3 rounded-[14px] px-4 py-3.5 text-[15px] font-semibold leading-[22px]',
              chairsideSession.isFirstConsultation
                ? 'bg-amber text-amber-text'
                : 'bg-rose text-red-text'
            ].join(' ')}
          >
            <ShieldAlert className="size-5 shrink-0" />
            <span>{chairsideSession.medicalAlert}</span>
          </div>
        )}

        <div className="mt-8">
          <h3 className="text-[24px] font-bold leading-[32px] text-ink">
            {chairsideSession.treatmentTitle}
          </h3>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            {chairsideSession.sessionProgressLabel}
          </p>
        </div>

        <div className="mt-7">
          <div className="flex items-center gap-4">
            <div className="text-[36px] font-bold leading-[44px] tracking-[-0.02em] text-ink tabular-nums">
              {paddedMinutes} / {chairsideSession.plannedMinutes} min
            </div>
            <button
              type="button"
              onClick={() => setIsRunning((prev) => !prev)}
              aria-label={isRunning ? 'Mettre le chronomètre en pause' : 'Démarrer le chronomètre'}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-tint text-deep transition hover:bg-mint"
            >
              {isRunning ? <Pause className="size-4" /> : <Play className="size-4" />}
            </button>
          </div>

          <div className="mt-3 h-2 w-full max-w-[414px] overflow-hidden rounded-full bg-tint">
            <div
              className="h-full rounded-full bg-action transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Button type="button" onClick={handleFinishSession} className="w-[224px]">
            Terminer la séance
          </Button>
        </div>
      </section>
    </div>
  )
}
