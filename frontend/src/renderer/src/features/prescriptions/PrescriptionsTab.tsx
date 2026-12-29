import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Lock, Plus, Printer, Send, Trash2 } from 'lucide-react'
import {
  createPrescription,
  detectAllergyConflicts,
  listPrescriptions,
  markPrescriptionPrinted
} from '../../api/prescriptions.api'
import { MEDICATION_CATALOG } from '../../data/dentalConstants'
import { Button } from '../../components/Button'
import { StatusPill } from '../../components/StatusPill'
import type { PatientRecord, PrescriptionItem, PrescriptionRecord } from '../../types/patients'
import { PatientPrintModal } from '../patients/PatientPrintModal'

interface PrescriptionsTabProps {
  patient: PatientRecord
  isDentist: boolean
  staffName: string
}

export function PrescriptionsTab({
  patient,
  isDentist,
  staffName
}: PrescriptionsTabProps): React.JSX.Element {
  const queryClient = useQueryClient()
  const [selectedMedIdx, setSelectedMedIdx] = useState(0)
  const [draftItems, setDraftItems] = useState<PrescriptionItem[]>([])
  const [dentistConfirmed, setDentistConfirmed] = useState(false)
  const [notes, setNotes] = useState('')
  const [printTarget, setPrintTarget] = useState<PrescriptionRecord | null>(null)
  const [showSendBlocked, setShowSendBlocked] = useState(false)

  const { data: prescriptions = [] } = useQuery({
    queryKey: ['prescriptions', patient.id],
    queryFn: () => listPrescriptions(patient.id)
  })

  const conflicts = useMemo(
    () => detectAllergyConflicts(patient.allergies, draftItems),
    [draftItems, patient.allergies]
  )

  const hasUnconfirmedConflict = conflicts.length > 0 && !(isDentist && dentistConfirmed)

  const addCatalogItem = (): void => {
    const med = MEDICATION_CATALOG[selectedMedIdx]
    if (!med) return
    setDraftItems((prev) => [
      ...prev,
      {
        id: `rxi-${Date.now()}`,
        medication: med.medication,
        dosage: med.defaultDosage,
        frequency: med.defaultFrequency,
        duration: med.defaultDuration,
        instructions: med.defaultInstructions,
        classTag: med.classTag
      }
    ])
    setDentistConfirmed(false)
  }

  const createMutation = useMutation({
    mutationFn: () =>
      createPrescription({
        patientId: patient.id,
        patientName: patient.fullName,
        dossierId: patient.dossierId,
        prescriber: isDentist ? staffName : 'Dr. Amine Benali',
        items: draftItems,
        allergies: patient.allergies,
        dentistConfirmedAllergyOverride: isDentist && dentistConfirmed,
        confirmedBy: isDentist && dentistConfirmed ? staffName : undefined,
        notes
      }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['prescriptions', patient.id] })
      setDraftItems([])
      setNotes('')
      setDentistConfirmed(false)
      if (!hasUnconfirmedConflict) {
        setPrintTarget(created)
      }
    }
  })

  return (
    <div className="flex flex-col gap-6">
      {/* Patient Allergies Summary */}
      {patient.allergies.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-[16px] border border-danger/30 bg-rose px-4 py-3">
          <AlertTriangle className="size-4 text-red-text" />
          <span className="text-[13px] font-bold text-red-text">
            Allergies actives au dossier :
          </span>
          {patient.allergies.map((alg) => (
            <StatusPill key={alg.id} tone="rose">
              Allergie à {alg.substance}
            </StatusPill>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Composer */}
        <div className="flex flex-col gap-3.5 rounded-[16px] border border-border bg-card p-4 shadow-soft lg:col-span-7">
          <h2 className="text-[16px] font-bold text-ink">Nouvelle ordonnance</h2>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedMedIdx}
              onChange={(e) => setSelectedMedIdx(Number(e.target.value))}
              className="h-[36px] min-w-[220px] flex-1 rounded-[9px] border border-border bg-app px-3 text-[13px] text-ink outline-none focus:border-deep"
            >
              {MEDICATION_CATALOG.map((m, idx) => (
                <option key={m.medication} value={idx}>
                  {m.medication} ({m.defaultDosage})
                </option>
              ))}
            </select>
            <Button size="sm" type="button" variant="secondary" onClick={addCatalogItem}>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Plus className="size-3.5 shrink-0" />
                Ajouter
              </span>
            </Button>
          </div>

          {draftItems.length === 0 ? (
            <div className="rounded-[14px] bg-app p-4 text-[13px] text-muted">
              Ajoutez un ou plusieurs médicaments pour vérifier les allergies et préparer l’impression A5.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {draftItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-[14px] border border-border bg-app p-3.5"
                >
                  <div>
                    <div className="font-bold text-ink">
                      {idx + 1}. {item.medication}
                    </div>
                    <div className="text-[13px] text-muted">
                      {item.dosage} · {item.frequency} · {item.duration}
                    </div>
                    <div className="text-[12px] text-muted">{item.instructions}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftItems((prev) => prev.filter((i) => i.id !== item.id))
                    }
                    className="rounded-[8px] p-1.5 text-muted hover:bg-rose hover:text-danger"
                    aria-label="Retirer le médicament"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Allergy Conflict Alert (E13 Alerte allergie) */}
          {conflicts.length > 0 && (
            <div className="flex flex-col gap-3 rounded-[16px] border-2 border-danger/50 bg-rose p-4">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-text" />
                <div>
                  <div className="text-[15px] font-bold text-red-text">Alerte allergie</div>
                  {conflicts.map((c, idx) => (
                    <p key={idx} className="mt-1 text-[13px] font-medium text-ink">
                      {c.message}
                    </p>
                  ))}
                </div>
              </div>

              {isDentist ? (
                <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] bg-white px-3 py-2.5 text-[13px] font-semibold text-red-text">
                  <input
                    type="checkbox"
                    checked={dentistConfirmed}
                    onChange={(e) => setDentistConfirmed(e.target.checked)}
                    className="size-4 accent-danger"
                  />
                  <span>
                    Confirmation Dentiste : je valide exceptionnellement cette prescription malgré l’allergie signalée
                  </span>
                </label>
              ) : (
                <div className="rounded-[10px] bg-white px-3 py-2 text-[12px] font-semibold text-red-text">
                  Impression bloquée : seul le Dentiste peut confirmer ou remplacer la molécule.
                </div>
              )}
            </div>
          )}

          {/* E13 Envoi non autorisé */}
          {showSendBlocked && (
            <div className="flex items-start gap-2.5 rounded-[14px] border border-warning bg-amber p-3.5 text-[13px] font-medium text-amber-text">
              <Lock className="mt-0.5 size-4 shrink-0" />
              <span>
                <strong>Envoi non autorisé :</strong> l’envoi numérique d’ordonnance est désactivé.
                Imprimez la fiche A5 et remettez-la signée au patient.
              </span>
            </div>
          )}

          <input
            type="text"
            placeholder="Note interne ou consigne complémentaire (optionnel)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="h-[40px] rounded-[10px] border border-border bg-app px-3 text-[13px] text-ink outline-none focus:border-deep"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button
              size="sm"
              type="button"
              variant="secondary"
              onClick={() => setShowSendBlocked(true)}
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Send className="size-3.5 shrink-0" />
                Envoyer
              </span>
            </Button>

            <Button
              size="sm"
              disabled={
                draftItems.length === 0 || hasUnconfirmedConflict || createMutation.isPending
              }
              onClick={() => createMutation.mutate()}
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Printer className="size-3.5 shrink-0" />
                Enregistrer & imprimer (A5)
              </span>
            </Button>
          </div>
        </div>

        {/* Right: History */}
        <div className="flex flex-col gap-3 rounded-[16px] border border-border bg-card p-4 shadow-soft lg:col-span-5">
          <h3 className="text-[16px] font-bold text-ink">
            Ordonnances de {patient.fullName}
          </h3>
          {prescriptions.length === 0 ? (
            <p className="text-[13px] text-muted">Aucune ordonnance enregistrée.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {prescriptions.map((rx) => (
                <div
                  key={rx.id}
                  className="flex flex-col gap-2 rounded-[14px] border border-border bg-app p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-ink">{rx.date}</span>
                    <StatusPill tone={rx.status === 'PRINTED' ? 'teal' : 'amber'}>
                      {rx.status === 'PRINTED' ? 'Imprimée' : 'Prête'}
                    </StatusPill>
                  </div>
                  <div className="text-[12px] text-muted">{rx.prescriber}</div>
                  <ul className="list-disc pl-4 text-[13px] text-ink">
                    {rx.items.map((it) => (
                      <li key={it.id}>
                        {it.medication} — {it.dosage}
                      </li>
                    ))}
                  </ul>
                  <div className="pt-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setPrintTarget(rx)}
                    >
                      <span className="inline-flex items-center gap-2 whitespace-nowrap">
                        <Printer className="size-3.5 shrink-0" />
                        Réimprimer A5
                      </span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <PatientPrintModal
        open={printTarget !== null}
        template="ORDONNANCE"
        patient={patient}
        prescription={printTarget}
        onClose={() => setPrintTarget(null)}
        onPrinted={() => {
          if (printTarget) {
            void markPrescriptionPrinted(printTarget.id).then(() =>
              queryClient.invalidateQueries({ queryKey: ['prescriptions', patient.id] })
            )
          }
        }}
      />
    </div>
  )
}
