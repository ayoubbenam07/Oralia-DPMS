import { apiClient } from './client'
import { ALL_FDI_TEETH } from '../data/dentalConstants'
import type {
  ClinicalHistoryEntry,
  CreatePatientInput,
  DuplicatePair,
  FamilyLink,
  ImagingItem,
  PatientAllergy,
  PatientAnamnesis,
  PatientCommunication,
  PatientDocument,
  PatientNoteTask,
  PatientRecord,
  PatientStatus,
  PerioSiteRecord,
  ToothCondition,
  ToothRecord,
  ToothSurface
} from '../types/patients'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapBackendPatient(raw: any): PatientRecord {
  const birthDate = raw.birthDate ? String(raw.birthDate).slice(0, 10) : '1990-01-01'
  const age = raw.birthDate
    ? Math.max(1, new Date().getFullYear() - Number(birthDate.slice(0, 4)))
    : 35

  const plans = Array.isArray(raw.treatmentPlans) ? raw.treatmentPlans : []
  const totalAgreedDA = plans.reduce(
    (sum: number, p: { totalPriceDA?: number }) => sum + (p.totalPriceDA ?? 0),
    0
  )
  const totalPaidDA = plans.reduce(
    (sum: number, p: { totalPaidDA?: number }) => sum + (p.totalPaidDA ?? 0),
    0
  )
  const remainingBalanceDA = plans.reduce(
    (sum: number, p: { remainingBalanceDA?: number }) => sum + (p.remainingBalanceDA ?? 0),
    0
  )

  const toothMap = new Map<number, ToothRecord>()
  for (const t of Array.isArray(raw.odontogramTeeth) ? raw.odontogramTeeth : []) {
    toothMap.set(Number(t.fdi), {
      fdi: Number(t.fdi),
      condition: (t.condition || 'HEALTHY') as ToothCondition,
      surfaces: (Array.isArray(t.surfaces) ? t.surfaces : []) as ToothSurface[],
      notes: t.notes || '',
      updatedAt: t.updatedAt ? String(t.updatedAt).slice(0, 10) : '',
      history: Array.isArray(t.history) ? t.history : []
    })
  }
  const odontogram: ToothRecord[] = ALL_FDI_TEETH.map(
    (fdi) =>
      toothMap.get(fdi) ?? {
        fdi,
        condition: 'HEALTHY',
        surfaces: [],
        notes: '',
        updatedAt: '',
        history: []
      }
  )

  const perioMap = new Map<number, PerioSiteRecord>()
  for (const s of Array.isArray(raw.perioSites) ? raw.perioSites : []) {
    perioMap.set(Number(s.fdi), {
      fdi: Number(s.fdi),
      pocketDepths: (Array.isArray(s.pocketDepths) && s.pocketDepths.length === 6
        ? s.pocketDepths
        : [2, 2, 3, 2, 2, 3]) as PerioSiteRecord['pocketDepths'],
      bleeding: Boolean(s.bleeding),
      mobility: (s.mobility ?? 0) as PerioSiteRecord['mobility'],
      recessionMm: s.recessionMm ?? 0
    })
  }
  const perioChart: PerioSiteRecord[] = [16, 11, 26, 36, 31, 46].map(
    (fdi) =>
      perioMap.get(fdi) ?? {
        fdi,
        pocketDepths: [2, 2, 3, 2, 2, 3],
        bleeding: false,
        mobility: 0,
        recessionMm: 0
      }
  )

  const alert = raw.medicalAlert || {}
  const clinicalSessions = Array.isArray(raw.clinicalSessions) ? raw.clinicalSessions : []

  return {
    id: raw.id,
    dossierId: raw.dossierId || `ORL-${String(raw.id).slice(0, 8).toUpperCase()}`,
    surname: raw.surname || '',
    firstName: raw.firstName || '',
    fullName: `${raw.firstName || ''} ${raw.surname || ''}`.trim(),
    telephone: raw.telephone || '',
    birthDate,
    age,
    gender: raw.gender === 'M' ? 'M' : 'F',
    address: raw.address || '',
    commune: raw.commune || 'Bouira',
    profession: raw.profession || '',
    isNewPatient: Boolean(raw.isNewPatient),
    hasRiskAlert: Boolean(raw.hasRiskAlert),
    status: (raw.status === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE') as PatientStatus,
    oraliaConsent: Boolean(raw.oraliaConsent),
    createdAt: raw.createdAt ? String(raw.createdAt).slice(0, 10) : '',
    lastVisitAt: clinicalSessions[0]?.sessionDate
      ? String(clinicalSessions[0].sessionDate).slice(0, 10)
      : raw.createdAt
        ? String(raw.createdAt).slice(0, 10)
        : '',
    remainingBalanceDA,
    totalAgreedDA,
    totalPaidDA,
    allergies: (Array.isArray(raw.allergies) ? raw.allergies : []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (a: any) => ({
        id: a.id,
        substance: a.substance,
        classTag: a.classTag || 'OTHER',
        severity: a.severity || 'MODERATE',
        reaction: a.reaction || '',
        recordedAt: a.recordedAt ? String(a.recordedAt).slice(0, 10) : '',
        recordedBy: a.recordedBy || 'Cabinet'
      })
    ),
    anamnesis: {
      hasHeartProblem: Boolean(alert.hasHeartProblem),
      hasDiabetes: Boolean(alert.hasDiabetes),
      hasHighBloodPressure: Boolean(alert.hasHighBloodPressure),
      hasBleedingDisorder: Boolean(alert.hasBleedingDisorder),
      isPregnant: Boolean(alert.isPregnant),
      currentMedications: alert.currentMedications || '',
      otherConditions: alert.otherConditions || '',
      isTreatmentSuspended: Boolean(alert.isTreatmentSuspended),
      suspensionReason: alert.suspensionReason || '',
      updatedAt: alert.updatedAt ? String(alert.updatedAt).slice(0, 10) : '',
      updatedBy: 'Cabinet'
    },
    odontogram,
    perioChart,
    clinicalHistory: clinicalSessions.map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (cs: any) => ({
        id: cs.id,
        date: cs.sessionDate ? String(cs.sessionDate).slice(0, 10) : '',
        act: cs.progressNotes || cs.workPerformed,
        category: cs.workPerformed || 'SOINS_CONSERVATEURS',
        practitioner: cs.recordedBy?.fullName || 'Dr. Amine Benali',
        notes: cs.postOpInstructions || ''
      })
    ),
    imaging: (Array.isArray(raw.imagingItems) ? raw.imagingItems : []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (img: any) => ({
        id: img.id,
        title: img.title,
        modality: img.modality,
        date: img.date ? String(img.date).slice(0, 10) : '',
        toothFdi: img.toothFdi ?? undefined,
        notes: img.notes || '',
        uploadedBy: img.uploadedBy || 'Cabinet'
      })
    ),
    documents: (Array.isArray(raw.documents) ? raw.documents : []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (d: any) => ({
        id: d.id,
        title: d.title,
        type: d.type,
        createdAt: d.createdAt ? String(d.createdAt).slice(0, 10) : '',
        signed: Boolean(d.signed),
        createdBy: d.createdBy || 'Cabinet',
        notes: d.notes || undefined
      })
    ),
    communications: (Array.isArray(raw.communications) ? raw.communications : []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (c: any) => ({
        id: c.id,
        channel: c.channel,
        direction: c.direction || 'OUTBOUND',
        subject: c.subject,
        message: c.message,
        sentAt: c.sentAt ? String(c.sentAt).slice(0, 16).replace('T', ' ') : '',
        status: c.status || 'DELIVERED',
        author: c.author || 'Cabinet'
      })
    ),
    notesTasks: (Array.isArray(raw.notesTasks) ? raw.notesTasks : []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (nt: any) => ({
        id: nt.id,
        kind: nt.kind || 'TASK',
        title: nt.title,
        body: nt.body || '',
        dueDate: nt.dueDate ? String(nt.dueDate).slice(0, 10) : undefined,
        assignedTo: nt.assignedTo || undefined,
        done: Boolean(nt.done),
        createdAt: nt.createdAt ? String(nt.createdAt).slice(0, 10) : '',
        author: nt.author || 'Cabinet'
      })
    ),
    familyLinks: (Array.isArray(raw.familyLinks) ? raw.familyLinks : []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (fl: any) => ({
        id: fl.id,
        relatedPatientId: fl.relatedPatientId,
        relatedFullName: fl.relatedPatient
          ? `${fl.relatedPatient.firstName} ${fl.relatedPatient.surname}`
          : '',
        relatedDossierId: fl.relatedPatient?.dossierId || '',
        relation: fl.relation,
        phone: fl.relatedPatient?.telephone || ''
      })
    )
  }
}

export async function listPatients(params?: {
  search?: string
  status?: PatientStatus | 'ALL'
  onlyNew?: boolean
  onlyRisk?: boolean
}): Promise<PatientRecord[]> {
  const { data } = await apiClient.get<{ patients: unknown[] }>('/patients', {
    params: {
      search: params?.search || undefined,
      status: params?.status,
      isNewPatient: params?.onlyNew ? true : undefined,
      hasRiskAlert: params?.onlyRisk ? true : undefined,
      limit: 100
    }
  })
  return (data?.patients ?? []).map(mapBackendPatient)
}

export async function getPatientById(patientId: string): Promise<PatientRecord | null> {
  const { data } = await apiClient.get(`/patients/${patientId}`)
  return data?.id ? mapBackendPatient(data) : null
}

export async function createPatient(input: CreatePatientInput): Promise<PatientRecord> {
  const { data } = await apiClient.post('/patients', {
    surname: input.surname.trim(),
    firstName: input.firstName.trim(),
    telephone: input.telephone.trim(),
    birthDate: input.birthDate || null,
    gender: input.gender || null,
    commune: input.commune || 'Bouira',
    oraliaConsent: input.oraliaConsent
  })
  return mapBackendPatient(data)
}

export async function updatePatientAnamnesis(
  patientId: string,
  anamnesis: PatientAnamnesis,
  allergies: PatientAllergy[]
): Promise<PatientRecord> {
  await apiClient.put(`/patients/${patientId}/anamnesis`, {
    anamnesis: {
      hasHeartProblem: anamnesis.hasHeartProblem,
      hasDiabetes: anamnesis.hasDiabetes,
      hasHighBloodPressure: anamnesis.hasHighBloodPressure,
      hasBleedingDisorder: anamnesis.hasBleedingDisorder,
      isPregnant: anamnesis.isPregnant,
      currentMedications: anamnesis.currentMedications || null,
      otherConditions: anamnesis.otherConditions || null,
      isTreatmentSuspended: anamnesis.isTreatmentSuspended,
      suspensionReason: anamnesis.suspensionReason || null
    },
    allergies: allergies.map((a) => ({
      substance: a.substance,
      classTag: a.classTag,
      severity: a.severity,
      reaction: a.reaction,
      recordedBy: a.recordedBy
    }))
  })
  const refreshed = await getPatientById(patientId)
  if (!refreshed) throw new Error('Dossier patient introuvable')
  return refreshed
}

export async function updateToothRecord(
  patientId: string,
  tooth: ToothRecord
): Promise<void> {
  await apiClient.put(`/patients/${patientId}/odontogram/${tooth.fdi}`, {
    condition: tooth.condition,
    surfaces: tooth.surfaces,
    notes: tooth.notes,
    history: tooth.history
  })
}

export async function updatePerioChart(
  patientId: string,
  perioChart: PerioSiteRecord[]
): Promise<void> {
  await apiClient.put(`/patients/${patientId}/perio`, { sites: perioChart })
}

export async function addClinicalHistoryEntry(
  patientId: string,
  entry: Omit<ClinicalHistoryEntry, 'id'>
): Promise<PatientRecord> {
  await apiClient.post(`/patients/${patientId}/history`, entry)
  const refreshed = await getPatientById(patientId)
  if (!refreshed) throw new Error('Dossier patient introuvable')
  return refreshed
}

export async function addImagingItem(
  patientId: string,
  item: Omit<ImagingItem, 'id'>
): Promise<PatientRecord> {
  await apiClient.post(`/patients/${patientId}/imaging`, item)
  const refreshed = await getPatientById(patientId)
  if (!refreshed) throw new Error('Dossier patient introuvable')
  return refreshed
}

export async function addPatientDocument(
  patientId: string,
  doc: Omit<PatientDocument, 'id'>
): Promise<PatientRecord> {
  await apiClient.post(`/patients/${patientId}/documents`, doc)
  const refreshed = await getPatientById(patientId)
  if (!refreshed) throw new Error('Dossier patient introuvable')
  return refreshed
}

export async function addCommunication(
  patientId: string,
  comm: Omit<PatientCommunication, 'id'>
): Promise<PatientRecord> {
  await apiClient.post(`/patients/${patientId}/communications`, comm)
  const refreshed = await getPatientById(patientId)
  if (!refreshed) throw new Error('Dossier patient introuvable')
  return refreshed
}

export async function upsertNoteTask(
  patientId: string,
  item: Omit<PatientNoteTask, 'id'> & { id?: string }
): Promise<PatientRecord> {
  await apiClient.post(`/patients/${patientId}/notes-tasks`, item)
  const refreshed = await getPatientById(patientId)
  if (!refreshed) throw new Error('Dossier patient introuvable')
  return refreshed
}

export async function addFamilyLink(
  patientId: string,
  link: Omit<FamilyLink, 'id'>
): Promise<PatientRecord> {
  await apiClient.post(`/patients/${patientId}/family`, {
    relatedPatientId: link.relatedPatientId,
    relation: link.relation
  })
  const refreshed = await getPatientById(patientId)
  if (!refreshed) throw new Error('Dossier patient introuvable')
  return refreshed
}

export async function setPatientStatus(
  patientId: string,
  status: PatientStatus
): Promise<PatientRecord> {
  await apiClient.patch(`/patients/${patientId}/status`, { status })
  const refreshed = await getPatientById(patientId)
  if (!refreshed) throw new Error('Dossier patient introuvable')
  return refreshed
}

export async function listDuplicatePairs(): Promise<DuplicatePair[]> {
  const { data } = await apiClient.get<DuplicatePair[]>('/patients/duplicates/list')
  return Array.isArray(data) ? data : []
}

export async function mergeDuplicatePatients(
  _pairId: string,
  primaryId: string,
  secondaryId: string
): Promise<void> {
  await apiClient.post('/patients/duplicates/merge', { primaryId, secondaryId })
}

export async function importPaperRecords(
  rows: Array<{ surname: string; firstName: string; telephone: string; notes?: string }>
): Promise<PatientRecord[]> {
  const { data } = await apiClient.post<unknown[]>('/patients/import-paper', { rows })
  return Array.isArray(data) ? data.map(mapBackendPatient) : []
}
