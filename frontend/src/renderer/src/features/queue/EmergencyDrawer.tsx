import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { useClinicStore } from '../../hooks/useClinicStore'

export function EmergencyDrawer(): React.JSX.Element {
  const { activeDrawer, closeDrawer, insertEmergency } = useClinicStore()
  const navigate = useNavigate()

  const [patientName, setPatientName] = useState('Yacine Boudiaf')
  const [reason, setReason] = useState('Douleur aiguë')
  const [validatedBy, setValidatedBy] = useState('Urgence validée par Dr. Benali')

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault()
    insertEmergency({ patientName, reason, validatedBy })
    navigate('/queue/c3b')
  }

  return (
    <SlideOverDrawer
      open={activeDrawer === 'emergency'}
      title="Insérer une urgence"
      subtitle="Seul le Dentiste décide de la priorité de passage."
      onClose={closeDrawer}
      footer={
        <Button type="submit" form="c3-emergency-form" className="min-w-[228px]">
          Confirmer la priorité
        </Button>
      }
    >
      <form id="c3-emergency-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="c3-patient" className="text-[14px] font-semibold text-ink">
            Patient
          </label>
          <input
            id="c3-patient"
            type="text"
            required
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="c3-reason" className="text-[14px] font-semibold text-ink">
            Motif
          </label>
          <input
            id="c3-reason"
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="c3-decision" className="text-[14px] font-semibold text-ink">
            Décision du dentiste
          </label>
          <input
            id="c3-decision"
            type="text"
            required
            value={validatedBy}
            onChange={(e) => setValidatedBy(e.target.value)}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
          />
        </div>
      </form>
    </SlideOverDrawer>
  )
}
