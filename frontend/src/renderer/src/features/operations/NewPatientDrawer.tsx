import { useState, type FormEvent } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '../../components/Button'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { useClinicStore } from '../../hooks/useClinicStore'

export function NewPatientDrawer(): React.JSX.Element {
  const { activeDrawer, closeDrawer, queue, showToast } = useClinicStore()

  const [lastName, setLastName] = useState('Zerrouki')
  const [firstName, setFirstName] = useState('Nour')
  const [phone, setPhone] = useState('0772 31 20 18')
  const [oraliaConsent, setOraliaConsent] = useState(true)

  const duplicateMatch = queue.find(
    (p) => p.phone.replace(/\s+/g, '') === phone.replace(/\s+/g, '')
  )

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault()
    closeDrawer()
    showToast(`Dossier créé pour ${firstName} ${lastName}.`)
  }

  return (
    <SlideOverDrawer
      open={activeDrawer === 'new-patient'}
      title="Nouveau patient"
      subtitle="Créez le dossier à partir des coordonnées du patient. Trois champs suffisent pour démarrer."
      onClose={closeDrawer}
      footer={
        <Button type="submit" form="e2-patient-form" className="min-w-[180px]">
          Créer le dossier
        </Button>
      }
    >
      <form id="e2-patient-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        {duplicateMatch && (
          <div className="flex items-start gap-2.5 rounded-[12px] bg-amber px-4 py-3 text-[13px] font-semibold text-amber-text">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              Numéro déjà connu : {duplicateMatch.fullName} ({duplicateMatch.dossierId}). Vérifiez
              avant de créer un doublon.
            </span>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="e2-last" className="text-[14px] font-semibold text-ink">
            Nom
          </label>
          <input
            id="e2-last"
            type="text"
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="e2-first" className="text-[14px] font-semibold text-ink">
            Prénom
          </label>
          <input
            id="e2-first"
            type="text"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="e2-phone" className="text-[14px] font-semibold text-ink">
            Téléphone
          </label>
          <input
            id="e2-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
          />
        </div>

        <label className="mt-1 flex cursor-pointer items-center gap-2.5 rounded-[12px] bg-app p-3 text-[13px] font-medium text-ink">
          <input
            type="checkbox"
            checked={oraliaConsent}
            onChange={(e) => setOraliaConsent(e.target.checked)}
            className="size-4 accent-button"
          />
          <span>Consentement explicite pour le partage Oralia</span>
        </label>
      </form>
    </SlideOverDrawer>
  )
}
