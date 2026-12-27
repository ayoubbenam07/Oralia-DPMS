import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { useEmergencyMutation } from './useQueueQueries'

const URGENCY_MOTIF_PRESETS = ['Douleur aiguë', 'Œdème / abcès', 'Traumatisme', 'Saignement']

export function EmergencyDrawer(): React.JSX.Element {
  const { persona } = useAuth()
  const { activeDrawer, closeDrawer, insertEmergency } = useClinicStore()
  const emergencyMutation = useEmergencyMutation()
  const navigate = useNavigate()

  const [patientName, setPatientName] = useState('Yacine Boudiaf')
  const [reason, setReason] = useState('Douleur aiguë')
  const [validatedBy, setValidatedBy] = useState('Urgence validée par Dr. Benali')

  const isDentist = persona.role === 'DENTIST'

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault()
    emergencyMutation.mutate({
      patientName,
      reason,
      validatedBy
    })
    insertEmergency({
      patientName,
      reason,
      validatedBy,
      actorName: persona.fullName
    })
    navigate('/queue/c3b')
  }

  return (
    <SlideOverDrawer
      open={activeDrawer === 'emergency'}
      title="Insérer une urgence"
      subtitle="Seul le Dentiste décide de la priorité de passage."
      onClose={closeDrawer}
      footer={
        <Button
          type="submit"
          form="c3-emergency-form"
          loading={emergencyMutation.isPending}
          className="min-w-[228px]"
        >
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
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep focus:bg-card"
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
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep focus:bg-card"
          />
          <div className="mt-1 flex flex-wrap gap-1.5">
            {URGENCY_MOTIF_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setReason(preset)}
                className={[
                  'cursor-pointer rounded-full border px-2.5 py-0.5 text-[12px] font-semibold transition',
                  reason === preset
                    ? 'border-deep bg-tint text-deep'
                    : 'border-border bg-card text-muted hover:bg-app hover:text-ink'
                ].join(' ')}
              >
                {preset}
              </button>
            ))}
          </div>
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
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep focus:bg-card"
          />
          <span className="text-[13px] text-muted">
            {isDentist
              ? 'Validation directe par Dr. Amine Benali · les patients suivants seront décalés de ~18 min.'
              : 'Confirmez l’accord oral du Dentiste avant d’insérer ce passage prioritaire.'}
          </span>
        </div>
      </form>
    </SlideOverDrawer>
  )
}
