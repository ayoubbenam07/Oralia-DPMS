import type { StaffRole, StaffUser } from './auth'

export type QueueStatus = 'WAITING' | 'LEFT' | 'CALLED_BACK' | 'IN_CHAIR' | 'COMPLETED'

export type AvatarTone = 'teal' | 'violet' | 'amber' | 'warning'

export type PillTone = 'teal' | 'violet' | 'amber' | 'rose' | 'neutral'

export interface DevPersona extends StaffUser {
  initials: string
  roleLabel: string
  syncPeer: string
  greetingName: string
  overviewRoute: '/b1' | '/b2' | '/b3' | '/b4'
}

export interface QueuePatient {
  id: string
  ticketNumber: string
  fullName: string
  initials: string
  reason: string
  tooth?: string
  sessionLabel?: string
  age?: number
  dossierId: string
  phone: string
  isNewPatient: boolean
  isEmergency?: boolean
  status: QueueStatus
  waitLabel: string
  estimatedMinutes: number
  isSuspended?: boolean
  suspensionReason?: string
  medicalAlert?: string
  allergies?: string[]
  avatarTone: AvatarTone
  arrivedAt?: string
  enteredChairAt?: string
  exitedAt?: string
  callbackOutcome?: string
}

export interface QueueTimelineEntry {
  id: string
  patientName: string
  arrivedAt: string
  inChairAt: string
  exitedAt: string
  status: 'COMPLETED' | 'IN_CHAIR' | 'WAITING'
}

export interface TodayAppointmentOption {
  id: string
  patientName: string
  phone: string
  reason: string
  scheduledTime: string
  isNewPatient: boolean
}

export interface ChairsideSession {
  patientId: string
  patientName: string
  subtitle: string
  medicalAlert: string | null
  treatmentTitle: string
  sessionProgressLabel: string
  elapsedMinutes: number
  plannedMinutes: number
  isFirstConsultation?: boolean
  tooth?: string
  remainingBalanceDa: number
}

export interface TomorrowReminder {
  id: string
  patientName: string
  initials: string
  time: string
  status: 'CONFIRMED' | 'REMINDER_SENT' | 'NO_RESPONSE'
  phone: string
  avatarTone: AvatarTone
}

export interface IncompleteDossier {
  id: string
  patientName: string
  initials: string
  reason: string
  missingField: string
  patientId: string
}

export interface NewDossierToday {
  id: string
  patientName: string
  initials: string
  reason: string
  time: string
}

export interface MedicalAlertItem {
  id: string
  patientName: string
  detail: string
  statusLabel: string
  severity: 'danger' | 'warning'
  targetPatientId?: string
}

export interface CabinetReminderItem {
  id: string
  code: string
  title: string
  detail: string
  statusLabel: string
  tone: 'teal' | 'warning'
}

export interface StockAlertItem {
  id: string
  title: string
  statusLabel: string
  quantityLabel: string
  tone: 'warning' | 'amber'
}

export interface PatientRecord {
  id: string
  dossierId: string
  fullName: string
  initials: string
  age: number
  phone: string
  isSuspended?: boolean
  medicalAlert?: string
  allergies?: string[]
  activePlanTitle?: string
  activePlanSessions?: string
  activePlanProgressPct?: number
  agreedAmountDa?: number
  paidAmountDa?: number
  remainingAmountDa?: number
  lastVisitDate?: string
  nextVisitDate?: string
}

export interface SearchResultItem {
  id: string
  category: 'PATIENTS' | 'APPOINTMENTS' | 'PAYMENTS'
  title: string
  subtitle: string
  route: string
  patientId?: string
  rolesAllowed?: StaffRole[]
}

export type ActiveDrawer =
  'arrival' | 'emergency' | 'recall' | 'new-patient' | 'new-appointment' | null

export type ActiveModal = 'suspended-treatment' | null

export type AppointmentShift = 'MORNING_4H' | 'AFTERNOON_3H'

export type AppointmentStatus =
  | 'BOOKED'
  | 'CONFIRMED'
  | 'ARRIVED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW'

export type CancellationReason = 'PATIENT' | 'CLINIC' | 'OTHER'

export interface AgendaAppointment {
  id: string
  patientId?: string
  patientName: string
  phone: string
  reason: string
  /** ISO date YYYY-MM-DD */
  dateIso: string
  /** Manual display time HH:MM */
  time: string
  shift: AppointmentShift
  status: AppointmentStatus
  isNewPatient: boolean
  medicalAlert?: string
  planId?: string
  planLabel?: string
  confirmedBy?: string
  confirmedAtLabel?: string
  cancellationReason?: CancellationReason
  cancellationNote?: string
}

export interface WaitlistRequest {
  id: string
  patientName: string
  phone: string
  requestLabel: string
  lastContactDate: string
  contactedToday?: boolean
  note?: string
}

export interface TreatmentSessionItem {
  id: string
  sessionNumber: number
  label: string
  dateDisplay: string
  status: 'COMPLETED' | 'ARRIVED' | 'BOOKED' | 'PENDING_MANUAL'
  appointmentId?: string
}

export interface TreatmentSessionPlan {
  id: string
  patientName: string
  phone: string
  treatmentTitle: string
  totalSessions: number
  sessions: TreatmentSessionItem[]
}

export interface ClosureRescheduleItem {
  id: string
  patientName: string
  phone: string
  initialDateDisplay: string
  initialDateIso: string
  notified: boolean
  rescheduledDateDisplay?: string
  rescheduledTime?: string
}

export interface ClinicClosurePeriod {
  id: string
  title: string
  startDateIso: string
  endDateIso: string
  startDisplay: string
  endDisplay: string
  reopenDisplay: string
  items: ClosureRescheduleItem[]
}

export interface AppointmentConflictState {
  patientName: string
  phone: string
  dateInput: string
  timeInput: string
  shift: AppointmentShift | ''
  planLabel: string
  conflictingPatientName: string
  isNewPatient: boolean
}

export interface AppointmentDrawerContext {
  patientName?: string
  phone?: string
  planLabel?: string
  planId?: string
  sessionId?: string
  waitlistId?: string
  closureId?: string
  closureItemId?: string
  subtitleHint?: string
  /** Only populated when returning from D4b conflict edit or D4c example mode */
  prefillDate?: string
  prefillTime?: string
  prefillShift?: AppointmentShift | ''
  isNewPatient?: boolean
}
