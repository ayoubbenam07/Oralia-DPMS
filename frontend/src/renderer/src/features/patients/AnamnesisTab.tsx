import { useState } from 'react'
import { AlertTriangle, Plus, Save, ShieldAlert, Trash2 } from 'lucide-react'
import { Button } from '../../components/Button'
import { StatusPill } from '../../components/StatusPill'
import type {
  AllergySeverity,
  PatientAllergy,
  PatientAnamnesis
} from '../../types/patients'

interface AnamnesisTabProps {
  anamnesis: PatientAnamnesis
  allergies: PatientAllergy[]
  readOnly: boolean
  canSuspendTreatment: boolean
  staffName: string
  onSave: (anamnesis: PatientAnamnesis, allergies: PatientAllergy[]) => Promise<void>
}

export function AnamnesisTab({
  anamnesis,
  allergies,
  readOnly,
  canSuspendTreatment,
  staffName,
  onSave
}: AnamnesisTabProps): React.JSX.Element {
  const [form, setForm] = useState<PatientAnamnesis>(anamnesis)
  const [allergyList, setAllergyList] = useState<PatientAllergy[]>(allergies)
  const [newSubstance, setNewSubstance] = useState('')
  const [newClassTag, setNewClassTag] = useState<PatientAllergy['classTag']>('PENICILLIN')
  const [newSeverity, setNewSeverity] = useState<AllergySeverity>('HIGH')
  const [newReaction, setNewReaction] = useState('')
  const [saving, setSaving] = useState(false)

  const handleAddAllergy = (): void => {
    if (!newSubstance.trim() || readOnly) return
    const item: PatientAllergy = {
      id: `alg-${Date.now()}`,
      substance: newSubstance.trim(),
      classTag: newClassTag,
      severity: newSeverity,
      reaction: newReaction.trim() || 'Réaction signalée par le patient',
      recordedAt: new Date().toISOString().slice(0, 10),
      recordedBy: staffName
    }
    setAllergyList((prev) => [item, ...prev])
    setNewSubstance('')
    setNewReaction('')
  }

  const handleSave = async (): Promise<void> => {
    if (readOnly) return
    setSaving(true)
    try {
      await onSave(
        {
          ...form,
          updatedAt: new Date().toISOString().slice(0, 10),
          updatedBy: staffName
        },
        allergyList
      )
    } finally {
      setSaving(false)
    }
  }

  const toggleFlag = (key: keyof PatientAnamnesis): void => {
    if (readOnly) return
    setForm((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
      {/* Left: Medical Conditions & Suspension */}
      <div className="flex flex-col gap-3.5 rounded-[16px] border border-border bg-card p-4 shadow-soft lg:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-bold text-ink">Anamnèse médicale</h2>
            <p className="text-[12px] text-muted">
              Mis à jour : {form.updatedAt || '—'} · {form.updatedBy}
            </p>
          </div>
          {!readOnly && (
            <Button size="sm" onClick={handleSave} disabled={saving}>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Save className="size-3.5 shrink-0" />
                {saving ? 'Enregistrement…' : 'Enregistrer'}
              </span>
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              { key: 'hasHeartProblem', label: 'Cardiopathie' },
              { key: 'hasDiabetes', label: 'Diabète' },
              { key: 'hasHighBloodPressure', label: 'Hypertension' },
              { key: 'hasBleedingDisorder', label: 'Coagulation' },
              { key: 'isPregnant', label: 'Grossesse' }
            ] as const
          ).map((item) => {
            const active = Boolean(form[item.key])
            return (
              <label
                key={item.key}
                className={`flex cursor-pointer items-center justify-between rounded-[10px] border px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                  active
                    ? 'border-warning bg-amber text-amber-text'
                    : 'border-border bg-app text-ink hover:border-deep/40'
                }`}
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  disabled={readOnly}
                  checked={active}
                  onChange={() => toggleFlag(item.key)}
                  className="size-3.5 accent-button"
                />
              </label>
            )
          })}
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          <div className="flex flex-col gap-1">
            <label className="text-[12px] font-semibold text-ink">
              Traitements médicamenteux en cours
            </label>
            <input
              type="text"
              disabled={readOnly}
              value={form.currentMedications}
              onChange={(e) => setForm({ ...form, currentMedications: e.target.value })}
              placeholder="Ex. Amlodipine 5 mg, Metformine…"
              className="h-[36px] rounded-[9px] border border-border bg-app px-3 text-[13px] text-ink outline-none focus:border-deep disabled:opacity-75"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[12px] font-semibold text-ink">Autres antécédents & notes</label>
            <textarea
              rows={2}
              disabled={readOnly}
              value={form.otherConditions}
              onChange={(e) => setForm({ ...form, otherConditions: e.target.value })}
              placeholder="Précisions médicales utiles au fauteuil…"
              className="rounded-[9px] border border-border bg-app p-2.5 text-[13px] text-ink outline-none focus:border-deep disabled:opacity-75"
            />
          </div>
        </div>

        {/* Treatment suspension (Dentist only) */}
        <div
          className={`rounded-[12px] border p-3 ${
            form.isTreatmentSuspended
              ? 'border-danger/40 bg-rose'
              : 'border-border bg-app'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="size-4 text-red-text" />
              <span className="text-[13px] font-bold text-ink">
                Suspension temporaire des soins
              </span>
            </div>
            <input
              type="checkbox"
              disabled={readOnly || !canSuspendTreatment}
              checked={form.isTreatmentSuspended}
              onChange={(e) => setForm({ ...form, isTreatmentSuspended: e.target.checked })}
              className="size-3.5 accent-danger"
            />
          </div>
          {form.isTreatmentSuspended && (
            <input
              type="text"
              disabled={readOnly || !canSuspendTreatment}
              value={form.suspensionReason}
              onChange={(e) => setForm({ ...form, suspensionReason: e.target.value })}
              placeholder="Motif de suspension (ex. avis cardiologique requis)…"
              className="mt-2 h-[34px] w-full rounded-[8px] border border-danger/30 bg-white px-3 text-[12.5px] text-ink outline-none"
            />
          )}
        </div>
      </div>

      {/* Right: Allergies */}
      <div className="flex flex-col gap-3 rounded-[16px] border border-border bg-card p-4 shadow-soft lg:col-span-5">
        <div>
          <h3 className="text-[16px] font-bold text-ink">Allergies déclarées</h3>
          <p className="text-[12px] text-muted">
            Contrôlées automatiquement lors des ordonnances.
          </p>
        </div>

        {allergyList.length === 0 ? (
          <div className="rounded-[10px] bg-app px-3 py-2.5 text-[12.5px] text-muted">
            Aucune allergie signalée.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {allergyList.map((alg) => (
              <div
                key={alg.id}
                className="flex items-start justify-between gap-2 rounded-[10px] border border-danger/30 bg-rose p-2.5"
              >
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="size-3.5 text-red-text" />
                    <span className="text-[13px] font-bold text-red-text">{alg.substance}</span>
                    <StatusPill tone={alg.severity === 'HIGH' ? 'rose' : 'amber'}>
                      {alg.severity === 'HIGH' ? 'Sévère' : 'Modérée'}
                    </StatusPill>
                  </div>
                  <div className="text-[12px] text-ink">{alg.reaction}</div>
                </div>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => setAllergyList((prev) => prev.filter((a) => a.id !== alg.id))}
                    className="rounded-[6px] p-1 text-muted hover:bg-white hover:text-danger"
                    aria-label="Retirer l’allergie"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {!readOnly && (
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <div className="text-[12px] font-bold text-ink">Ajouter une allergie</div>
            <input
              type="text"
              placeholder="Substance (ex. Pénicilline, Latex…)"
              value={newSubstance}
              onChange={(e) => setNewSubstance(e.target.value)}
              className="h-[34px] rounded-[9px] border border-border bg-app px-3 text-[12.5px] text-ink outline-none focus:border-deep"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newClassTag}
                onChange={(e) =>
                  setNewClassTag(e.target.value as PatientAllergy['classTag'])
                }
                className="h-[34px] rounded-[9px] border border-border bg-app px-2.5 text-[12.5px] text-ink"
              >
                <option value="PENICILLIN">Pénicillines</option>
                <option value="NSAID">AINS</option>
                <option value="ANESTHETIC">Anesthésiques</option>
                <option value="LATEX">Latex</option>
                <option value="OTHER">Autre</option>
              </select>
              <select
                value={newSeverity}
                onChange={(e) => setNewSeverity(e.target.value as AllergySeverity)}
                className="h-[34px] rounded-[9px] border border-border bg-app px-2.5 text-[12.5px] text-ink"
              >
                <option value="HIGH">Sévère</option>
                <option value="MODERATE">Modérée</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="Réaction observée…"
              value={newReaction}
              onChange={(e) => setNewReaction(e.target.value)}
              className="h-[34px] rounded-[9px] border border-border bg-app px-3 text-[12.5px] text-ink outline-none focus:border-deep"
            />
            <Button type="button" size="sm" variant="secondary" onClick={handleAddAllergy}>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Plus className="size-3.5 shrink-0" />
                Ajouter à la liste
              </span>
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
