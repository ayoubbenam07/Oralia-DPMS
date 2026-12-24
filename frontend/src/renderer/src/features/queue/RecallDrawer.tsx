import { useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { useClinicStore } from '../../hooks/useClinicStore'

export function RecallDrawer(): React.JSX.Element {
  const { activeDrawer, closeDrawer, queue, recallTargetId, markRecalled } = useClinicStore()
  const target =
    queue.find((item) => item.id === recallTargetId) ?? queue.find((i) => i.status === 'LEFT')
  const [outcome, setOutcome] = useState('')

  const patientName = target?.fullName ?? 'Amine Hamidi'
  const phone = target?.phone ?? '0550 23 61 14'

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault()
    markRecalled(target?.id ?? 'q-amine', outcome || 'En route')
  }

  return (
    <SlideOverDrawer
      open={activeDrawer === 'recall'}
      title="Rappeler un patient"
      subtitle={`${patientName} est sorti de la salle d’attente.`}
      onClose={closeDrawer}
      footer={
        <Button type="submit" form="c5-recall-form" className="min-w-[228px]">
          Marquer appelé
        </Button>
      }
    >
      <form id="c5-recall-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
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
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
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
