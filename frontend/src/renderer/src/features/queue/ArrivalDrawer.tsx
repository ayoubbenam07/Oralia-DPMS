import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { Button } from '../../components/Button'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { TODAY_APPOINTMENT_OPTIONS } from '../../data/clinicMockData'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { useCheckInMutation } from './useQueueQueries'

export function ArrivalDrawer(): React.JSX.Element {
  const { persona } = useAuth()
  const { activeDrawer, closeDrawer, confirmArrival } = useClinicStore()
  const checkInMutation = useCheckInMutation()
  const navigate = useNavigate()

  const [selectedAptId, setSelectedAptId] = useState<string>(TODAY_APPOINTMENT_OPTIONS[0].id)
  const [patientName, setPatientName] = useState(TODAY_APPOINTMENT_OPTIONS[0].patientName)
  const [phone, setPhone] = useState(TODAY_APPOINTMENT_OPTIONS[0].phone)
  const [reason, setReason] = useState(TODAY_APPOINTMENT_OPTIONS[0].reason)
  const [noSmartphone, setNoSmartphone] = useState(false)
  const [isWalkIn, setIsWalkIn] = useState(false)

  const handleSelectAppointment = (aptId: string): void => {
    setSelectedAptId(aptId)
    const found = TODAY_APPOINTMENT_OPTIONS.find((opt) => opt.id === aptId)
    if (!found) return
    setPatientName(found.patientName)
    setPhone(found.phone)
    setReason(found.reason)
  }

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault()
    checkInMutation.mutate({
      patientName,
      phone,
      reason,
      noSmartphone,
      isWalkIn,
      isNewPatientPriority: true
    })
    confirmArrival({
      patientName,
      phone,
      reason,
      noSmartphone,
      isWalkIn,
      actorName: persona.fullName
    })
    navigate('/queue/c1b')
  }

  const isKarimSelected = patientName.trim().toLowerCase() === 'karim benali'

  return (
    <SlideOverDrawer
      open={activeDrawer === 'arrival'}
      title="Enregistrer une arrivée"
      subtitle="Choisissez un rendez-vous du jour ou identifiez un patient de passage."
      onClose={closeDrawer}
      footer={
        <Button
          type="submit"
          form="c2-arrival-form"
          loading={checkInMutation.isPending}
          className="min-w-[228px]"
        >
          Confirmer l’arrivée
        </Button>
      }
    >
      <form id="c2-arrival-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        {!isWalkIn && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-muted uppercase">
              Rendez-vous du jour
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TODAY_APPOINTMENT_OPTIONS.map((apt) => {
                const selected = apt.id === selectedAptId
                return (
                  <button
                    key={apt.id}
                    type="button"
                    onClick={() => handleSelectAppointment(apt.id)}
                    className={[
                      'cursor-pointer rounded-full border px-3 py-1 text-[12px] font-semibold transition',
                      selected
                        ? 'border-deep bg-tint text-deep'
                        : 'border-border bg-card text-muted hover:bg-app hover:text-ink'
                    ].join(' ')}
                  >
                    {apt.scheduledTime} · {apt.patientName}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="c2-patient" className="text-[14px] font-semibold text-ink">
            Patient
          </label>
          <input
            id="c2-patient"
            type="text"
            required
            value={patientName}
            placeholder={isWalkIn ? 'Nom et prénom du patient' : undefined}
            onChange={(e) => setPatientName(e.target.value)}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep focus:bg-card"
          />
          <span className="text-[13px] text-muted">
            {isWalkIn
              ? 'Patient de passage · Sans rendez-vous'
              : `Rendez-vous du jour · ${reason || 'Consultation'}`}
          </span>
        </div>

        {isKarimSelected && (
          <div className="flex items-start gap-2.5 rounded-[12px] bg-rose px-3.5 py-2.5 text-[13px] font-semibold text-red-text">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>
              Dossier P-0024 : traitement suspendu (avis cardiologue requis avant passage au
              fauteuil).
            </span>
          </div>
        )}

        {isWalkIn && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="c2-reason" className="text-[14px] font-semibold text-ink">
              Motif de passage
            </label>
            <input
              id="c2-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex. Consultation, douleur dentaire…"
              className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep focus:bg-card"
            />
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="c2-phone" className="text-[14px] font-semibold text-ink">
            Téléphone
          </label>
          <input
            id="c2-phone"
            type="tel"
            required
            value={phone}
            placeholder="06XX XX XX XX"
            onChange={(e) => setPhone(e.target.value)}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep focus:bg-card"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="c2-no-phone" className="text-[14px] font-semibold text-ink">
            Patient sans smartphone
          </label>
          <select
            id="c2-no-phone"
            value={noSmartphone ? 'OUI' : 'NON'}
            onChange={(e) => setNoSmartphone(e.target.value === 'OUI')}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep focus:bg-card"
          >
            <option value="NON">Non</option>
            <option value="OUI">Oui</option>
          </select>
          <span className="text-[13px] text-muted">Si activé : appeler le patient au guichet.</span>
        </div>

        <button
          type="button"
          onClick={() => {
            const nextWalkIn = !isWalkIn
            setIsWalkIn(nextWalkIn)
            if (nextWalkIn) {
              setPatientName('')
              setPhone('')
              setReason('Patient de passage')
            } else {
              handleSelectAppointment(TODAY_APPOINTMENT_OPTIONS[0].id)
            }
          }}
          className="mt-1 self-start cursor-pointer text-[14px] font-bold text-deep hover:underline"
        >
          {isWalkIn ? '‹ Revenir aux rendez-vous du jour' : 'Patient de passage ›'}
        </button>
      </form>
    </SlideOverDrawer>
  )
}
