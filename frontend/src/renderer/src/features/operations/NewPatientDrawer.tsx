import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle } from 'lucide-react'
import { createPatient, listPatients } from '../../api/patients.api'
import { Button } from '../../components/Button'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { useClinicStore } from '../../hooks/useClinicStore'

export function NewPatientDrawer(): React.JSX.Element {
  const { activeDrawer, closeDrawer, showToast } = useClinicStore()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [surname, setSurname] = useState('')
  const [firstName, setFirstName] = useState('')
  const [telephone, setTelephone] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [commune, setCommune] = useState('Bouira')
  const [oraliaConsent, setOraliaConsent] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const { data: patients = [] } = useQuery({
    queryKey: ['patients', 'all'],
    queryFn: () => listPatients({ status: 'ALL' }),
    enabled: activeDrawer === 'new-patient'
  })

  const normalizedPhone = telephone.replace(/\s+/g, '')
  const duplicateMatch = patients.find((p) => {
    const samePhone =
      normalizedPhone.length >= 6 && p.telephone.replace(/\s+/g, '') === normalizedPhone
    const sameName =
      surname.trim().length > 1 &&
      firstName.trim().length > 1 &&
      p.surname.toLowerCase() === surname.trim().toLowerCase() &&
      p.firstName.toLowerCase() === firstName.trim().toLowerCase()
    return samePhone || sameName
  })

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if (!surname.trim() || !firstName.trim() || !telephone.trim()) return
    setSubmitting(true)
    try {
      const created = await createPatient({
        surname,
        firstName,
        telephone,
        birthDate: birthDate || undefined,
        commune,
        oraliaConsent
      })
      await queryClient.invalidateQueries({ queryKey: ['patients'] })
      closeDrawer()
      setSurname('')
      setFirstName('')
      setTelephone('')
      setBirthDate('')
      showToast({
        title: `Dossier ${created.dossierId} créé pour ${created.fullName}`,
        variant: 'success'
      })
      navigate(`/patients/${created.id}`)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SlideOverDrawer
      open={activeDrawer === 'new-patient'}
      title="Nouveau patient"
      subtitle="Créez le dossier à partir des coordonnées du patient. Trois champs suffisent pour démarrer."
      onClose={closeDrawer}
      footer={
        <Button
          type="submit"
          form="e2-patient-form"
          disabled={submitting}
          className="min-w-[180px]"
        >
          {submitting ? 'Création…' : 'Créer le dossier'}
        </Button>
      }
    >
      <form id="e2-patient-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        {duplicateMatch && (
          <div className="flex flex-col gap-2 rounded-[12px] bg-amber px-4 py-3 text-[13px] font-semibold text-amber-text">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>
                Doublon détecté : {duplicateMatch.fullName} ({duplicateMatch.dossierId} ·{' '}
                {duplicateMatch.telephone}). Vérifiez avant de créer un second dossier.
              </span>
            </div>
            <div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  closeDrawer()
                  navigate(`/patients/${duplicateMatch.id}`)
                }}
              >
                Ouvrir le dossier existant
              </Button>
            </div>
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
            placeholder="Ex. Zerrouki"
            value={surname}
            onChange={(e) => setSurname(e.target.value)}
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
            placeholder="Ex. Nour"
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
            placeholder="0550 00 00 00"
            value={telephone}
            onChange={(e) => setTelephone(e.target.value)}
            className="h-[44px] rounded-[10px] border border-border bg-app px-3.5 text-[15px] text-ink outline-none focus:border-deep"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="e2-birth" className="text-[13px] font-semibold text-ink">
              Date de naissance (optionnel)
            </label>
            <input
              id="e2-birth"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="h-[42px] rounded-[10px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="e2-commune" className="text-[13px] font-semibold text-ink">
              Commune
            </label>
            <input
              id="e2-commune"
              type="text"
              value={commune}
              onChange={(e) => setCommune(e.target.value)}
              className="h-[42px] rounded-[10px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
            />
          </div>
        </div>

        <label className="mt-1 flex cursor-pointer items-center gap-2.5 rounded-[12px] bg-app p-3 text-[13px] font-medium text-ink">
          <input
            type="checkbox"
            checked={oraliaConsent}
            onChange={(e) => setOraliaConsent(e.target.checked)}
            className="size-4 accent-button"
          />
          <span>Consentement explicite pour le partage Oralia (rappels & suivi)</span>
        </label>
      </form>
    </SlideOverDrawer>
  )
}
