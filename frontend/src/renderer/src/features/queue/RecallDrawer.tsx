import { useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { useCallbackMutation } from './useQueueQueries'

export function RecallDrawer(): React.JSX.Element {
  const { persona } = useAuth()
  const { activeDrawer, closeDrawer, queue, recallTargetId, openDrawer, markRecalled } =
    useClinicStore()
  const callbackMutation = useCallbackMutation()

  const leftPatients = queue.filter((item) => item.status === 'LEFT')
  const target =
    queue.find((item) => item.id === recallTargetId) ??
    leftPatients[0] ??
    queue.find((i) => i.id === 'q-amine')

  const [outcome, setOutcome] = useState('')

  const patientName = target?.fullName ?? 'Amine Hamidi'
  const phone = target?.phone ?? '0550 23 61 14'

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault()
    const targetId = target?.id ?? 'q-amine'
    const finalOutcome = outcome || 'En route'
    callbackMutation.mutate({ queueItemId: targetId, outcome: finalOutcome })
    markRecalled(targetId, finalOutcome, persona.fullName)
    setOutcome('')
  }

  return (
    <SlideOverDrawer
      open={activeDrawer === 'recall'}
      title="Rappeler un patient"
      subtitle={`${patientName} est sorti de la salle d’attente.`}
      onClose={closeDrawer}
      footer={
        <Button
          type="submit"
          form="c5-recall-form"
          loading={callbackMutation.isPending}
          className="min-w-[228px]"
        >
          Marquer appelé
        </Button>
      }
    >
      <form id="c5-recall-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        {leftPatients.length > 1 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-muted uppercase">Patients sortis</span>
            <div className="flex flex-wrap gap-1.5">
              {leftPatients.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => openDrawer('recall', p.id)}
                  className={[
                    'cursor-pointer rounded-full border px-3 py-1 text-[12px] font-semibold transition',
                    target?.id === p.id
                      ? 'border-deep bg-tint text-deep'
                      : 'border-border bg-card text-muted hover:bg-app'
                  ].join(' ')}
                >
                  {p.fullName}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label className="text-[14px] font-semibold text-ink" htmlFor="c5-patient">
            Patient
          </label>
          <input
            id="c5-patient"
            type="text"
            readOnly
            value={patientName}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[14px] font-semibold text-ink" htmlFor="c5-phone">
            Téléphone
          </label>
          <input
            id="c5-phone"
            type="text"
            readOnly
            value={phone}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[14px] font-semibold text-ink" htmlFor="c5-outcome">
            Résultat
          </label>
          <select
            id="c5-outcome"
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep focus:bg-card"
          >
            <option value="">Sélectionner le résultat de l’appel</option>
            <option value="En route">En route vers le cabinet</option>
            <option value="Revenu en salle">Revenu en salle d’attente</option>
            <option value="Ne répond pas">Ne répond pas</option>
          </select>
        </div>
      </form>
    </SlideOverDrawer>
  )
}
