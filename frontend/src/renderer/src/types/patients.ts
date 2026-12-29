export type PatientStatus = 'ACTIVE' | 'ARCHIVED'

export type AllergySeverity = 'HIGH' | 'MODERATE'

export interface PatientAllergy {
  id: string
  substance: string
  classTag: 'PENICILLIN' | 'NSAID' | 'ANESTHETIC' | 'LATEX' | 'OTHER'
  severity: AllergySeverity
  reaction: string
  recordedAt: string
  recordedBy: string
}

export interface PatientAnamnesis {
  hasHeartProblem: boolean
  hasDiabetes: boolean
  hasHighBloodPressure: boolean
  hasBleedingDisorder: boolean
  isPregnant: boolean
  currentMedications: string
  otherConditions: string
  isTreatmentSuspended: boolean
  suspensionReason: string
  updatedAt: string
  updatedBy: string
}

export type ToothCondition =
  | 'HEALTHY'
  | 'CARIES'
  | 'FILLED'
  | 'CROWN'
  | 'ENDO'
  | 'IMPLANT'
  | 'MISSING'
  | 'EXTRACTION_PLANNED'
  | 'BRIDGE'

export type ToothSurface = 'M' | 'D' | 'O' | 'V' | 'L'

export interface ToothHistoryEntry {
  id: string
  date: string
  act: string
  practitioner: string
  note?: string
}

export interface ToothRecord {
  fdi: number
  condition: ToothCondition
  surfaces: ToothSurface[]
  notes: string
  updatedAt: string
  history: ToothHistoryEntry[]
}

export interface PerioSiteRecord {
  fdi: number
  pocketDepths: [number, number, number, number, number, number]
  bleeding: boolean
  mobility: 0 | 1 | 2 | 3
  recessionMm: number
}

export interface ClinicalHistoryEntry {
  id: string
  date: string
  act: string
  category: string
  toothFdi?: number
  practitioner: string
  notes: string
  amountDA?: number
}

export interface ImagingItem {
  id: string
  title: string
  modality: 'PANORAMIQUE' | 'RETRO_ALVEOLAIRE' | 'CBCT' | 'PHOTO_CLINIQUE'
  date: string
  toothFdi?: number
  notes: string
  uploadedBy: string
}

export interface PatientDocument {
  id: string
  title: string
  type: 'CONSENTEMENT' | 'CERTIFICAT' | 'ATTESTATION' | 'ADRESSAGE' | 'LABO' | 'FICHE'
  createdAt: string
  signed: boolean
  createdBy: string
  notes?: string
}

export interface PatientCommunication {
  id: string
  channel: 'APP_ORALIA' | 'SMS' | 'APPEL'
  direction: 'OUTBOUND' | 'INBOUND'
  subject: string
  message: string
  sentAt: string
  status: 'DELIVERED' | 'READ' | 'FAILED'
  author: string
}

export interface PatientNoteTask {
  id: string
  kind: 'NOTE' | 'TASK'
  title: string
  body: string
  dueDate?: string
  assignedTo?: string
  done: boolean
  createdAt: string
  author: string
}

export interface FamilyLink {
  id: string
  relatedPatientId: string
  relatedFullName: string
  relatedDossierId: string
  relation: 'CONJOINT' | 'ENFANT' | 'PARENT' | 'FRATRIE' | 'AUTRE'
  phone: string
}

export interface PatientRecord {
  id: string
  dossierId: string
  surname: string
  firstName: string
  fullName: string
  telephone: string
  birthDate: string
  age: number
  gender: 'M' | 'F'
  address: string
  commune: string
  profession: string
  isNewPatient: boolean
  hasRiskAlert: boolean
  status: PatientStatus
  oraliaConsent: boolean
  createdAt: string
  lastVisitAt: string
  nextAppointmentAt?: string
  remainingBalanceDA: number
  totalAgreedDA: number
  totalPaidDA: number
  allergies: PatientAllergy[]
  anamnesis: PatientAnamnesis
  odontogram: ToothRecord[]
  perioChart: PerioSiteRecord[]
  clinicalHistory: ClinicalHistoryEntry[]
  imaging: ImagingItem[]
  documents: PatientDocument[]
  communications: PatientCommunication[]
  notesTasks: PatientNoteTask[]
  familyLinks: FamilyLink[]
}

export interface CreatePatientInput {
  surname: string
  firstName: string
  telephone: string
  birthDate?: string
  gender?: 'M' | 'F'
  commune?: string
  oraliaConsent: boolean
}

export interface DuplicatePair {
  id: string
  primaryId: string
  secondaryId: string
  reason: string
  confidence: 'HIGH' | 'MEDIUM'
}

export type MedicationClassTag = 'PENICILLIN' | 'NSAID' | 'ANALGESIC' | 'ANTISEPTIC' | 'OTHER'

export interface PrescriptionItem {
  id: string
  medication: string
  dosage: string
  frequency: string
  duration: string
  instructions: string
  classTag: MedicationClassTag
}

export interface AllergyConflict {
  allergyId: string
  allergySubstance: string
  medication: string
  severity: AllergySeverity
  message: string
}

export interface PrescriptionRecord {
  id: string
  patientId: string
  patientName: string
  dossierId: string
  date: string
  prescriber: string
  items: PrescriptionItem[]
  allergyConflicts: AllergyConflict[]
  dentistConfirmedAllergyOverride: boolean
  confirmedBy?: string
  confirmedAt?: string
  status: 'DRAFT' | 'READY' | 'PRINTED'
  notes?: string
}
