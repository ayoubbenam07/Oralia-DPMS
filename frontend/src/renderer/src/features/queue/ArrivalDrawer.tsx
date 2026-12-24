import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { useClinicStore } from '../../hooks/useClinicStore'

export function ArrivalDrawer(): React.JSX.Element {
  const { activeDrawer, closeDrawer, confirmArrival } = useClinicStore()
  const navigate = useNavigate()

  const [patientName, setPatientName] = useState('Nadia Mansouri')
  const [phone, setPhone] = useState('0661 98 76 54')
  const [noSmartphone, setNoSmartphone] = useState(false)
  const [isWalkIn, setIsWalkIn] = useState(false)

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault()
    confirmArrival({ patientName, phone, noSmartphone, isWalkIn })
    navigate('/queue/c1b')
  }

  return (
    <SlideOverDrawer
      open={activeDrawer === 'arrival'}
      title="Enregistrer une arrivée"
      subtitle="Choisissez un rendez-vous du jour ou identifiez un patient de passage."
      onClose={closeDrawer}
      footer={
        <Button type="submit" form="c2-arrival-form" className="min-w-[228px]">
          Confirmer l’arrivée
        </Button>
      }
    >
      <form id="c2-arrival-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="c2-patient" className="text-[14px] font-semibold text-ink">
            Patient
          </label>
          <input
            id="c2-patient"
            type="text"
            required
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
          />
          <span className="text-[13px] text-muted">
            {isWalkIn
              ? 'Patient de passage · Sans rendez-vous'
              : 'Rendez-vous du jour · Consultation'}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="c2-phone" className="text-[14px] font-semibold text-ink">
            Téléphone
          </label>
          <input
            id="c2-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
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
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
          >
            <option value="NON">Non</option>
            <option value="OUI">Oui</option>
          </select>
          <span className="text-[13px] text-muted">Si activé : appeler le patient au guichet.</span>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsWalkIn((prev) => !prev)
            if (!isWalkIn) {
              setPatientName('')
              setPhone('')
            } else {
              setPatientName('Nadia Mansouri')
              setPhone('0661 98 76 54')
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
