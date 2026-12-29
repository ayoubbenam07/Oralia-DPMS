import { apiClient } from './client'
import type {
  AllergyConflict,
  PatientAllergy,
  PrescriptionItem,
  PrescriptionRecord
} from '../types/patients'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapBackendPrescription(raw: any): PrescriptionRecord {
  const patientName = raw.patient
    ? `${raw.patient.firstName || ''} ${raw.patient.surname || ''}`.trim()
    : ''
  const rawItems = Array.isArray(raw.medicationsJson) ? raw.medicationsJson : []
  const items: PrescriptionItem[] = rawItems.map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (it: any, idx: number) => ({
      id: it.id || `rxi-${idx}`,
      medication: it.medication || it.name || '',
      dosage: it.dosage || '',
      frequency: it.frequency || '',
      duration: it.duration || (it.durationDays ? `${it.durationDays} jours` : ''),
      instructions: it.instructions || '',
      classTag: it.classTag || 'OTHER'
    })
  )

  return {
    id: raw.id,
    patientId: raw.patientId,
    patientName,
    dossierId: raw.patient?.dossierId || '',
    date: raw.issuedDate ? String(raw.issuedDate).slice(0, 10) : '',
    prescriber: raw.prescriber || 'Dr. Amine Benali',
    items,
    allergyConflicts: Array.isArray(raw.allergyConflictsJson) ? raw.allergyConflictsJson : [],
    dentistConfirmedAllergyOverride: Boolean(raw.dentistConfirmedOverride),
    confirmedBy: raw.confirmedBy || undefined,
    confirmedAt: raw.confirmedAt ? String(raw.confirmedAt) : undefined,
    status: (raw.status === 'PRINTED' ? 'PRINTED' : 'READY') as PrescriptionRecord['status'],
    notes: raw.notes || raw.careInstructions || undefined
  }
}

const PENICILLIN_KEYWORDS = ['amoxicilline', 'penicilline', 'pénicilline', 'augmentin', 'ampicilline']
const NSAID_KEYWORDS = ['ibuprofene', 'ibuprofène', 'ketoprofene', 'kétoprofène', 'diclofenac', 'aspirine']

export function detectAllergyConflicts(
  allergies: PatientAllergy[],
  items: PrescriptionItem[]
): AllergyConflict[] {
  const conflicts: AllergyConflict[] = []
  for (const item of items) {
    const medLower = item.medication.toLowerCase()
    for (const alg of allergies) {
      const algLower = alg.substance.toLowerCase()
      const matchesPenicillin =
        (alg.classTag === 'PENICILLIN' || algLower.includes('pénicilline') || algLower.includes('penicilline')) &&
        (item.classTag === 'PENICILLIN' || PENICILLIN_KEYWORDS.some((kw) => medLower.includes(kw)))
      const matchesNsaid =
        (alg.classTag === 'NSAID' || algLower.includes('ains') || algLower.includes('ibuprof')) &&
        (item.classTag === 'NSAID' || NSAID_KEYWORDS.some((kw) => medLower.includes(kw)))
      const directMatch = medLower.includes(algLower) || algLower.includes(medLower)

      if (matchesPenicillin || matchesNsaid || directMatch) {
        conflicts.push({
          allergyId: alg.id,
          allergySubstance: alg.substance,
          medication: item.medication,
          severity: alg.severity,
          message: `Allergie à ${alg.substance} signalée (${alg.reaction}). Une confirmation du Dentiste est requise avant d’imprimer.`
        })
      }
    }
  }
  return conflicts
}

export async function listPrescriptions(patientId?: string): Promise<PrescriptionRecord[]> {
  const url = patientId ? `/prescriptions/patient/${patientId}` : '/prescriptions'
  const { data } = await apiClient.get<unknown[]>(url)
  return Array.isArray(data) ? data.map(mapBackendPrescription) : []
}

export async function createPrescription(input: {
  patientId: string
  patientName: string
  dossierId: string
  prescriber: string
  items: PrescriptionItem[]
  allergies: PatientAllergy[]
  dentistConfirmedAllergyOverride: boolean
  confirmedBy?: string
  notes?: string
}): Promise<PrescriptionRecord> {
  const { data } = await apiClient.post('/prescriptions', {
    patientId: input.patientId,
    items: input.items,
    dentistConfirmedAllergyOverride: input.dentistConfirmedAllergyOverride,
    notes: input.notes || null
  })
  return mapBackendPrescription(data)
}

export async function markPrescriptionPrinted(rxId: string): Promise<PrescriptionRecord | null> {
  const { data } = await apiClient.patch(`/prescriptions/${rxId}/printed`)
  return data?.id ? mapBackendPrescription(data) : null
}
