import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, RotateCcw } from 'lucide-react'
import { Button } from '../../components/Button'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_CHAIRSIDE_SESSION, NOTE_TEMPLATES } from '../../data/clinicMockData'
import { useClinicStore } from '../../hooks/useClinicStore'

const CASH_PRESETS = [
  { code: 'V1', amount: 1000 },
  { code: 'V2', amount: 2000 },
  { code: 'V5', amount: 5000 },
  { code: 'V10', amount: 10000 }
]

export function FastVisitPage(): React.JSX.Element {
  const { chairsideSession, lastFastVisit, saveFastVisit, undoFastVisit, showToast } =
    useClinicStore()
  const navigate = useNavigate()

  const activePatient = chairsideSession ?? INITIAL_CHAIRSIDE_SESSION

  const [treatmentLabel, setTreatmentLabel] = useState<string>(
    `${activePatient.treatmentTitle} · ${activePatient.sessionProgressLabel}`
  )
  const [clinicalNote, setClinicalNote] = useState<string>(NOTE_TEMPLATES[0])
  const [templateIdx, setTemplateIdx] = useState<number>(0)
  const [cashAmount, setCashAmount] = useState<number>(2000)
  const [nextDate, setNextDate] = useState<string>('')
  const [isSaved, setIsSaved] = useState<boolean>(false)
  const [undoSecondsLeft, setUndoSecondsLeft] = useState<number>(10)

  const handleSave = useCallback(() => {
    saveFastVisit({
      patientName: activePatient.patientName,
      treatmentLabel,
      clinicalNote,
      cashAmountDa: cashAmount,
      nextDate
    })
    setIsSaved(true)
    setUndoSecondsLeft(10)
  }, [activePatient.patientName, cashAmount, clinicalNote, nextDate, saveFastVisit, treatmentLabel])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isSaved) {
        e.preventDefault()
        handleSave()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleSave, isSaved])

  useEffect(() => {
    if (!isSaved || undoSecondsLeft <= 0) return
    const timer = window.setTimeout(() => {
      setUndoSecondsLeft((prev) => prev - 1)
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [isSaved, undoSecondsLeft])

  const cycleTemplate = (): void => {
    const next = (templateIdx + 1) % NOTE_TEMPLATES.length
    setTemplateIdx(next)
    setClinicalNote(NOTE_TEMPLATES[next])
  }

  const remainingBalance = Math.max(activePatient.remainingBalanceDa - cashAmount, 0)

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div>
        <div className="text-[13px] font-semibold leading-[18px] text-muted">Patients</div>
        <h1 className="mt-0.5 text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Visite rapide
        </h1>
        <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
          Saisissez les soins, la note et la prochaine date en un seul pass
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left Context Card */}
        <div className="rounded-[24px] bg-card p-6 shadow-soft lg:col-span-6">
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">Séance au fauteuil</h2>
          <p className="mt-3 text-[15px] font-medium leading-[22px] text-muted">
            {activePatient.treatmentTitle} · {activePatient.patientName}
          </p>
        </div>

        {/* Right Panel: Form or Confirmation */}
        <div className="lg:col-span-6">
          {!isSaved ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSave()
              }}
              className="flex flex-col gap-4 rounded-[24px] bg-card p-6 shadow-soft"
            >
              <div>
                <h2 className="text-[20px] font-bold leading-[28px] text-ink">
                  {activePatient.patientName}
                </h2>
                <p className="text-[14px] text-muted">{activePatient.treatmentTitle}</p>
                {activePatient.medicalAlert && (
                  <div className="mt-2.5">
                    <StatusPill tone="rose">{activePatient.medicalAlert}</StatusPill>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[14px] font-semibold text-ink" htmlFor="fv-soins">
                  Soins
                </label>
                <input
                  id="fv-soins"
                  type="text"
                  value={treatmentLabel}
                  onChange={(e) => setTreatmentLabel(e.target.value)}
                  className="h-[42px] rounded-[10px] border border-border bg-app px-3.5 text-[14px] text-ink outline-none focus:border-deep"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[14px] font-semibold text-ink" htmlFor="fv-note">
                  Note clinique
                </label>
                <input
                  id="fv-note"
                  type="text"
                  value={clinicalNote}
                  onChange={(e) => setClinicalNote(e.target.value)}
                  className="h-[42px] rounded-[10px] border border-border bg-app px-3.5 text-[14px] text-ink outline-none focus:border-deep"
                />
                <button
                  type="button"
                  onClick={cycleTemplate}
                  className="self-start cursor-pointer text-[13px] font-semibold text-deep hover:underline"
                >
                  Utiliser un modèle de note
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap gap-2">
                  {CASH_PRESETS.map((preset) => {
                    const selected = cashAmount === preset.amount
                    return (
                      <button
                        key={preset.code}
                        type="button"
                        onClick={() => setCashAmount(preset.amount)}
                        className={[
                          'cursor-pointer rounded-full px-3 py-1 text-[13px] font-semibold transition',
                          selected ? 'bg-button text-card' : 'bg-tint text-deep hover:bg-mint'
                        ].join(' ')}
                      >
                        {preset.code}
                      </button>
                    )
                  })}
                </div>

                <label className="text-[14px] font-semibold text-ink" htmlFor="fv-cash">
                  Paiement en espèces
                </label>
                <input
                  id="fv-cash"
                  type="number"
                  min={0}
                  step={500}
                  value={cashAmount}
                  onChange={(e) => setCashAmount(Number(e.target.value) || 0)}
                  className="h-[42px] rounded-[10px] border border-border bg-app px-3.5 text-[14px] text-ink outline-none focus:border-deep"
                />
                <span className="text-[13px] font-medium text-muted">
                  Solde après ce versement : {remainingBalance.toLocaleString('fr-FR')} DA
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[14px] font-semibold text-ink" htmlFor="fv-next-date">
                  Prochaine date
                </label>
                <input
                  id="fv-next-date"
                  type="text"
                  value={nextDate}
                  onChange={(e) => setNextDate(e.target.value)}
                  placeholder="JJ/MM/AAAA"
                  className="h-[42px] rounded-[10px] border border-border bg-app px-3.5 text-[14px] text-ink outline-none placeholder:text-muted focus:border-deep"
                />
                <span className="text-[13px] text-muted">
                  Indiquez la date fixée par le Dentiste.
                </span>
              </div>

              <div className="mt-1 flex flex-col items-start gap-2">
                <Button type="submit" className="min-w-[202px]">
                  Enregistrer la visite
                </Button>
                <span className="text-[13px] text-muted">Ctrl + Entrée pour enregistrer</span>
              </div>
            </form>
          ) : (
            <div className="flex flex-col items-start gap-4 rounded-[24px] bg-card p-6 shadow-soft">
              <StatusPill tone="teal">
                <CheckCircle2 className="mr-1.5 size-4" />
                Séance enregistrée
              </StatusPill>

              <p className="text-[15px] font-medium leading-[22px] text-ink">
                La note et les soins de {lastFastVisit?.patientName ?? activePatient.patientName}{' '}
                sont enregistrés.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={undoSecondsLeft <= 0}
                  onClick={() => {
                    undoFastVisit()
                    setIsSaved(false)
                  }}
                >
                  <RotateCcw className="size-4" />
                  Annuler
                </Button>

                <Button
                  type="button"
                  onClick={() => {
                    showToast('Fauteuil libéré — prêt pour le patient suivant.')
                    navigate('/queue/c1b')
                  }}
                >
                  Retour à la file
                </Button>
              </div>

              <p className="text-[13px] text-muted">
                {undoSecondsLeft > 0
                  ? `Annulation possible pendant ${undoSecondsLeft} seconde${undoSecondsLeft > 1 ? 's' : ''}.`
                  : 'Délai d’annulation expiré.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
