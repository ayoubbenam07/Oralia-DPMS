import { useState, type FormEvent } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '../../components/Button'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { useClinicStore } from '../../hooks/useClinicStore'

export function AppointmentDrawer(): React.JSX.Element {
  const { activeDrawer, closeDrawer, showToast } = useClinicStore()

  const [patient, setPatient] = useState('Lina Aït Ali')
  const [date, setDate] = useState('')
  const [period, setPeriod] = useState('')
  const [time, setTime] = useState('')
  const [plan, setPlan] = useState('Soins conservateurs · séance 1/3')
  const [confirmed, setConfirmed] = useState(false)

  const handleClose = (): void => {
    setConfirmed(false)
    setDate('')
    setTime('')
    closeDrawer()
  }

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault()
    setConfirmed(true)
    showToast(`Rendez-vous enregistré pour ${patient}.`)
  }

  return (
    <SlideOverDrawer
      open={activeDrawer === 'new-appointment'}
      title="Fixer un rendez-vous"
      subtitle="La date et l’heure sont saisies d’après les indications du dentiste."
      onClose={handleClose}
      footer={
        confirmed ? (
          <Button type="button" onClick={handleClose} className="min-w-[200px]">
            Revenir à l’agenda
          </Button>
        ) : (
          <Button type="submit" form="d4-rdv-form" className="min-w-[228px]">
            Confirmer le rendez-vous
          </Button>
        )
      }
    >
      {confirmed ? (
        <div className="flex flex-col gap-3 rounded-[18px] bg-tint p-5 text-deep">
          <div className="flex items-center gap-2 text-[18px] font-bold">
            <CheckCircle2 className="size-5" />
            <span>Rendez-vous enregistré</span>
          </div>
          <p className="text-[14px] text-ink">
            {patient} · {date || 'Date manuelle'} à {time || 'Heure manuelle'} ({plan})
          </p>
        </div>
      ) : (
        <form id="d4-rdv-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="d4-patient" className="text-[14px] font-semibold text-ink">
              Patient
            </label>
            <input
              id="d4-patient"
              type="text"
              required
              value={patient}
              onChange={(e) => setPatient(e.target.value)}
              className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
            />
            <span className="text-[13px] text-muted">0661 38 29 47</span>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="d4-date" className="text-[14px] font-semibold text-ink">
              Date · saisie manuelle
            </label>
            <input
              id="d4-date"
              type="text"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              placeholder="JJ/MM/AAAA"
              className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none placeholder:text-muted focus:border-deep"
            />
            <span className="text-[13px] text-muted">
              Le dentiste fixe la date entre 1 jour et 1 mois.
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="d4-period" className="text-[14px] font-semibold text-ink">
              Période
            </label>
            <select
              id="d4-period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
            >
              <option value="">Choisir une période</option>
              <option value="Matin">Matin (08:30 – 12:30)</option>
              <option value="Après-midi">Après-midi (13:30 – 17:30)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="d4-time" className="text-[14px] font-semibold text-ink">
              Heure · saisie manuelle
            </label>
            <input
              id="d4-time"
              type="text"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              placeholder="HH:MM"
              className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none placeholder:text-muted focus:border-deep"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="d4-plan" className="text-[14px] font-semibold text-ink">
              Plan associé
            </label>
            <input
              id="d4-plan"
              type="text"
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
            />
          </div>
        </form>
      )}
    </SlideOverDrawer>
  )
}
