import type {
  AgendaAppointment,
  CabinetReminderItem,
  ChairsideSession,
  ClinicClosurePeriod,
  DevPersona,
  IncompleteDossier,
  MedicalAlertItem,
  NewDossierToday,
  PatientRecord,
  QueuePatient,
  QueueTimelineEntry,
  SearchResultItem,
  StockAlertItem,
  TodayAppointmentOption,
  TomorrowReminder,
  TreatmentSessionPlan,
  WaitlistRequest
} from '../types/clinic'
import type { StaffRole } from '../types/auth'

export const DEV_PERSONAS: Record<StaffRole, DevPersona> = {
  DENTIST: {
    id: 'staff-dentist-1',
    fullName: 'Dr. Amine Benali',
    username: 'dr.benali',
    role: 'DENTIST',
    pcStation: 'PC 1',
    initials: 'AB',
    roleLabel: 'Dentiste',
    syncPeer: 'PC 2',
    greetingName: 'Dr. Benali',
    overviewRoute: '/b1'
  },
  INFORMATICIENNE: {
    id: 'staff-info-1',
    fullName: 'Sarah Meziane',
    username: 's.meziane',
    role: 'INFORMATICIENNE',
    pcStation: 'PC 1',
    initials: 'SM',
    roleLabel: 'Informaticienne',
    syncPeer: 'PC 2',
    greetingName: 'Sarah',
    overviewRoute: '/b2'
  },
  RECEPTIONIST: {
    id: 'staff-rec-1',
    fullName: 'Yasmine Haddad',
    username: 'y.haddad',
    role: 'RECEPTIONIST',
    pcStation: 'PC 2',
    initials: 'YH',
    roleLabel: 'Réceptionniste',
    syncPeer: 'PC 1',
    greetingName: 'Yasmine',
    overviewRoute: '/b3'
  },
  ASSISTANT: {
    id: 'staff-asst-1',
    fullName: 'Fatima Cherif',
    username: 'f.cherif',
    role: 'ASSISTANT',
    pcStation: 'PC 1',
    initials: 'FC',
    roleLabel: 'Assistante',
    syncPeer: 'PC 2',
    greetingName: 'Fatima',
    overviewRoute: '/b4'
  }
}

export const INITIAL_QUEUE: QueuePatient[] = [
  {
    id: 'q-nadia',
    ticketNumber: 'A-014',
    fullName: 'Nadia Mansouri',
    initials: 'NM',
    reason: 'Consultation',
    dossierId: 'P-0128',
    phone: '0661 98 76 54',
    isNewPatient: true,
    status: 'WAITING',
    waitLabel: '≈ 18 min',
    estimatedMinutes: 18,
    medicalAlert: 'Anamnèse à compléter avant les soins',
    avatarTone: 'violet',
    arrivedAt: '10:30'
  },
  {
    id: 'q-lina',
    ticketNumber: 'A-015',
    fullName: 'Lina Boudiaf',
    initials: 'LB',
    reason: 'Soins conservateurs',
    dossierId: 'P-0092',
    phone: '0551 44 19 82',
    isNewPatient: false,
    status: 'WAITING',
    waitLabel: '≈ 36 min',
    estimatedMinutes: 36,
    avatarTone: 'teal',
    arrivedAt: '10:34'
  },
  {
    id: 'q-amine',
    ticketNumber: 'A-016',
    fullName: 'Amine Hamidi',
    initials: 'AH',
    reason: 'Contrôle',
    dossierId: 'P-0071',
    phone: '0550 23 61 14',
    isNewPatient: false,
    status: 'LEFT',
    waitLabel: '≈ 54 min',
    estimatedMinutes: 54,
    avatarTone: 'amber',
    arrivedAt: '10:15'
  },
  {
    id: 'q-sofia',
    ticketNumber: 'A-017',
    fullName: 'Sofia Amrani',
    initials: 'SA',
    reason: 'Contrôle · séance 3/4',
    dossierId: 'P-0064',
    phone: '0770 88 12 45',
    isNewPatient: false,
    status: 'WAITING',
    waitLabel: '≈ 72 min',
    estimatedMinutes: 72,
    avatarTone: 'teal',
    arrivedAt: '10:38'
  },
  {
    id: 'q-mehdi',
    ticketNumber: 'A-018',
    fullName: 'Mehdi Aït Ali',
    initials: 'MA',
    reason: 'Prothèse fixe',
    dossierId: 'P-0058',
    phone: '0662 11 90 33',
    isNewPatient: false,
    status: 'WAITING',
    waitLabel: '≈ 90 min',
    estimatedMinutes: 90,
    avatarTone: 'teal',
    arrivedAt: '10:39'
  },
  {
    id: 'q-samir',
    ticketNumber: 'A-019',
    fullName: 'Samir Mekki',
    initials: 'SM',
    reason: 'Prothèse fixe',
    dossierId: 'P-0049',
    phone: '0554 76 30 09',
    isNewPatient: false,
    status: 'WAITING',
    waitLabel: '≈ 108 min',
    estimatedMinutes: 108,
    avatarTone: 'teal',
    arrivedAt: '10:40'
  }
]

export const INITIAL_CHAIRSIDE_SESSION: ChairsideSession = {
  patientId: 'p-rachid',
  patientName: 'Rachid Kaci',
  subtitle: '46 ans · Dossier patient',
  medicalAlert: 'Anamnèse · Hypertension',
  treatmentTitle: 'Soins conservateurs · dent 16',
  sessionProgressLabel: 'Séance 2 sur 3',
  elapsedMinutes: 12,
  plannedMinutes: 18,
  tooth: '16',
  remainingBalanceDa: 8000
}

export const NADIA_CHAIRSIDE_SESSION: ChairsideSession = {
  patientId: 'q-nadia',
  patientName: 'Nadia Mansouri',
  subtitle: 'Nouveau dossier · 25/11/2026',
  medicalAlert: 'Anamnèse à compléter avant les soins',
  treatmentTitle: 'Consultation initiale',
  sessionProgressLabel: 'Première consultation · Aucun plan actif',
  elapsedMinutes: 0,
  plannedMinutes: 18,
  isFirstConsultation: true,
  remainingBalanceDa: 2500
}

export const REVENUE_MONTHLY_SERIES = {
  '2026': [
    { month: 'Janv.', amount: 880000 },
    { month: 'Fév.', amount: 910000 },
    { month: 'Mars', amount: 945000 },
    { month: 'Avr.', amount: 1015000 },
    { month: 'Mai', amount: 995000 },
    { month: 'Juin', amount: 960000 },
    { month: 'Juil.', amount: 790000 },
    { month: 'Août', amount: 160000 },
    { month: 'Sept.', amount: 1045000 },
    { month: 'Oct.', fullLabel: 'Octobre 2026', amount: 1110000 },
    { month: 'Nov.', amount: 990000 }
  ],
  '2025': [
    { month: 'Janv.', amount: 740000 },
    { month: 'Fév.', amount: 790000 },
    { month: 'Mars', amount: 820000 },
    { month: 'Avr.', amount: 860000 },
    { month: 'Mai', amount: 890000 },
    { month: 'Juin', amount: 915000 },
    { month: 'Juil.', amount: 680000 },
    { month: 'Août', amount: 210000 },
    { month: 'Sept.', amount: 930000 },
    { month: 'Oct.', fullLabel: 'Octobre 2025', amount: 970000 },
    { month: 'Nov.', amount: 905000 }
  ]
} as const

export const PATIENT_FLOW_DAILY = [
  { day: 'Sam.', patients: 19, active: false },
  { day: 'Lun.', patients: 22, active: false },
  { day: 'Mar.', patients: 21, active: false },
  { day: 'Mer.', patients: 24, active: true },
  { day: 'Jeu.', patients: 18, active: false }
]

export const INCOMPLETE_DOSSIERS: IncompleteDossier[] = [
  {
    id: 'inc-1',
    patientName: 'Nadia Mansouri',
    initials: 'NM',
    reason: 'Premier rendez-vous',
    missingField: 'Anamnèse',
    patientId: 'q-nadia'
  },
  {
    id: 'inc-2',
    patientName: 'Rachid Kaci',
    initials: 'RK',
    reason: 'Soins conservateurs',
    missingField: 'Note de séance',
    patientId: 'p-rachid'
  },
  {
    id: 'inc-3',
    patientName: 'Lina Aït Ali',
    initials: 'LA',
    reason: 'Vérification du numéro',
    missingField: 'Identité',
    patientId: 'p-lina-ait'
  }
]

export const NEW_DOSSIERS_TODAY: NewDossierToday[] = [
  {
    id: 'nd-1',
    patientName: 'Nadia Mansouri',
    initials: 'NM',
    reason: 'Consultation',
    time: '10:30'
  },
  {
    id: 'nd-2',
    patientName: 'Yacine Boudiaf',
    initials: 'YB',
    reason: 'Bilan initial',
    time: '09:15'
  },
  {
    id: 'nd-3',
    patientName: 'Sofia Aït Ali',
    initials: 'SA',
    reason: 'Consultation',
    time: '08:45'
  }
]

export const INITIAL_TOMORROW_REMINDERS: TomorrowReminder[] = [
  {
    id: 'rem-1',
    patientName: 'Hocine Meziani',
    initials: 'HM',
    time: '08:30',
    status: 'CONFIRMED',
    phone: '0552 10 44 12',
    avatarTone: 'teal'
  },
  {
    id: 'rem-2',
    patientName: 'Fatiha Bensalem',
    initials: 'FB',
    time: '09:30',
    status: 'REMINDER_SENT',
    phone: '0661 28 33 70',
    avatarTone: 'teal'
  },
  {
    id: 'rem-3',
    patientName: 'Karim Zerrouki',
    initials: 'KZ',
    time: '10:30',
    status: 'NO_RESPONSE',
    phone: '0771 54 09 18',
    avatarTone: 'amber'
  },
  {
    id: 'rem-4',
    patientName: 'Meriem Haddad',
    initials: 'MH',
    time: '13:30',
    status: 'CONFIRMED',
    phone: '0558 91 20 14',
    avatarTone: 'teal'
  },
  {
    id: 'rem-5',
    patientName: 'Nabil Ouali',
    initials: 'NO',
    time: '14:15',
    status: 'NO_RESPONSE',
    phone: '0664 09 73 21',
    avatarTone: 'amber'
  }
]

export const ASSISTANT_MEDICAL_ALERTS: MedicalAlertItem[] = [
  {
    id: 'ma-1',
    patientName: 'Rachid Kaci',
    detail: 'Hypertension',
    statusLabel: 'Au fauteuil',
    severity: 'danger',
    targetPatientId: 'p-rachid'
  },
  {
    id: 'ma-2',
    patientName: 'Nadia Mansouri',
    detail: 'Anamnèse à compléter',
    statusLabel: 'À vérifier',
    severity: 'warning',
    targetPatientId: 'q-nadia'
  },
  {
    id: 'ma-3',
    patientName: 'Amina Hamdi',
    detail: 'Dossier à risque',
    statusLabel: 'Dossier',
    severity: 'danger',
    targetPatientId: 'p-karim'
  }
]

export const ASSISTANT_CABINET_REMINDERS: CabinetReminderItem[] = [
  {
    id: 'cr-1',
    code: 'ST',
    title: 'Cycle 2026-1187',
    detail: '134 °C · 18 min',
    statusLabel: 'Conforme',
    tone: 'teal'
  },
  {
    id: 'cr-2',
    code: 'AU',
    title: 'Autoclave',
    detail: 'Contrôle le 15/12/2026',
    statusLabel: 'Planifié',
    tone: 'teal'
  },
  {
    id: 'cr-3',
    code: 'AI',
    title: 'Aiguilles 30G',
    detail: '3 boîtes · seuil 4',
    statusLabel: 'Stock bas',
    tone: 'warning'
  }
]

export const CRITICAL_ALERTS_DENTIST = [
  {
    id: 'ca-1',
    title: 'Rachid Kaci',
    detail: 'Anamnèse · Hypertension',
    statusLabel: 'Au fauteuil',
    severity: 'danger' as const,
    route: '/b5'
  },
  {
    id: 'ca-2',
    title: 'Articaïne',
    detail: '42 cartouches · seuil 50',
    statusLabel: 'Stock bas',
    severity: 'warning' as const,
    route: '/stock/alerts'
  },
  {
    id: 'ca-3',
    title: 'Ciment provisoire',
    detail: 'Péremption en décembre 2026',
    statusLabel: 'À vérifier',
    severity: 'warning' as const,
    route: '/stock/alerts'
  }
]

export const STOCK_ALERTS: StockAlertItem[] = [
  {
    id: 'st-1',
    title: 'Articaïne cartouches',
    statusLabel: 'Sous le seuil',
    quantityLabel: '42 unités · seuil 50',
    tone: 'warning'
  },
  {
    id: 'st-2',
    title: 'Aiguilles 30G',
    statusLabel: 'Sous le seuil',
    quantityLabel: '3 boîtes · seuil 4',
    tone: 'warning'
  },
  {
    id: 'st-3',
    title: 'Ciment provisoire',
    statusLabel: 'Péremption proche',
    quantityLabel: 'À contrôler en décembre 2026',
    tone: 'amber'
  }
]

export const KARIM_BENALI_RECORD: PatientRecord = {
  id: 'p-karim',
  dossierId: 'P-0024',
  fullName: 'Karim Benali',
  initials: 'KB',
  age: 55,
  phone: '0555 12 34 56',
  isSuspended: true,
  medicalAlert: 'Anamnèse · Cardiaque · Hypertension · Diabète',
  allergies: ['Allergie à la pénicilline'],
  activePlanTitle: 'Implants · 2 implants',
  activePlanSessions: '2 séances sur 4',
  activePlanProgressPct: 50,
  agreedAmountDa: 120000,
  paidAmountDa: 60000,
  remainingAmountDa: 60000,
  lastVisitDate: '12/05/2026',
  nextVisitDate: 'Non fixée'
}

export const TODAY_APPOINTMENT_OPTIONS: TodayAppointmentOption[] = [
  {
    id: 'apt-nadia',
    patientName: 'Nadia Mansouri',
    phone: '0661 98 76 54',
    reason: 'Consultation',
    scheduledTime: '10:15',
    isNewPatient: true
  },
  {
    id: 'apt-lina',
    patientName: 'Lina Boudiaf',
    phone: '0551 44 19 82',
    reason: 'Soins conservateurs',
    scheduledTime: '10:30',
    isNewPatient: false
  },
  {
    id: 'apt-sofia',
    patientName: 'Sofia Amrani',
    phone: '0770 88 12 45',
    reason: 'Contrôle · séance 3/4',
    scheduledTime: '11:00',
    isNewPatient: false
  },
  {
    id: 'apt-karim',
    patientName: 'Karim Benali',
    phone: '0555 12 34 56',
    reason: 'Suivi implantologie',
    scheduledTime: '11:30',
    isNewPatient: false
  }
]

export const QUEUE_TIMELINE_TODAY: QueueTimelineEntry[] = [
  {
    id: 'tl-1',
    patientName: 'Yacine Boudiaf',
    arrivedAt: '09:10',
    inChairAt: '09:27',
    exitedAt: '09:45',
    status: 'COMPLETED'
  },
  {
    id: 'tl-2',
    patientName: 'Sofia Aït Ali',
    arrivedAt: '09:35',
    inChairAt: '09:53',
    exitedAt: '10:11',
    status: 'COMPLETED'
  },
  {
    id: 'tl-3',
    patientName: 'Rachid Kaci',
    arrivedAt: '10:12',
    inChairAt: '10:30',
    exitedAt: '—',
    status: 'IN_CHAIR'
  },
  {
    id: 'tl-4',
    patientName: 'Nadia Mansouri',
    arrivedAt: '10:30',
    inChairAt: '—',
    exitedAt: '—',
    status: 'WAITING'
  }
]

export const GLOBAL_SEARCH_ITEMS: SearchResultItem[] = [
  {
    id: 'sr-1',
    category: 'PATIENTS',
    title: 'Karim Benali',
    subtitle: 'Dossier P-0024 · traitement suspendu',
    route: '/queue/c4a',
    patientId: 'p-karim'
  },
  {
    id: 'sr-2',
    category: 'PATIENTS',
    title: 'Rachid Kaci',
    subtitle: 'Dossier P-0018 · Au fauteuil · Hypertension',
    route: '/b5',
    patientId: 'p-rachid'
  },
  {
    id: 'sr-3',
    category: 'APPOINTMENTS',
    title: 'Nadia Mansouri',
    subtitle: 'Consultation · 25/11/2026',
    route: '/queue',
    patientId: 'q-nadia'
  },
  {
    id: 'sr-4',
    category: 'APPOINTMENTS',
    title: 'Lina Boudiaf',
    subtitle: 'Soins conservateurs · 25/11/2026',
    route: '/queue',
    patientId: 'q-lina'
  },
  {
    id: 'sr-5',
    category: 'PAYMENTS',
    title: 'Samir Mekki',
    subtitle: 'Dossier individuel · solde 15 000 DA',
    route: '/payments',
    rolesAllowed: ['DENTIST', 'RECEPTIONIST']
  }
]

export const NOTE_TEMPLATES = [
  'Contrôle occlusal et reprise du composite.',
  'Anesthésie locale réalisée, préparation cavitaire et obturation provisoire.',
  'Bilan initial complet : radiographie panoramique et plan de soins proposé.'
]

export const AGENDA_PATIENT_OPTIONS: Array<{
  id: string
  fullName: string
  phone: string
  isNewPatient: boolean
  defaultPlan?: string
}> = [
  {
    id: 'p-lina-ait',
    fullName: 'Lina Aït Ali',
    phone: '0661 38 29 47',
    isNewPatient: false,
    defaultPlan: 'Soins conservateurs · séance 1/3'
  },
  {
    id: 'p-sofia-amrani',
    fullName: 'Sofia Amrani',
    phone: '0770 88 12 45',
    isNewPatient: false,
    defaultPlan: 'Contrôle · séance 4/4'
  },
  {
    id: 'p-hocine',
    fullName: 'Hocine Meziani',
    phone: '0552 10 44 12',
    isNewPatient: true,
    defaultPlan: 'Consultation · Nouveau patient'
  },
  {
    id: 'p-rachid',
    fullName: 'Rachid Kaci',
    phone: '0551 18 90 22',
    isNewPatient: false,
    defaultPlan: 'Soins conservateurs · séance 3/3'
  },
  {
    id: 'q-nadia',
    fullName: 'Nadia Mansouri',
    phone: '0661 98 76 54',
    isNewPatient: true,
    defaultPlan: 'Consultation'
  },
  {
    id: 'p-yacine',
    fullName: 'Yacine Boudiaf',
    phone: '0551 77 45 10',
    isNewPatient: false,
    defaultPlan: 'Soins conservateurs'
  },
  {
    id: 'p-amina',
    fullName: 'Amina Hamdi',
    phone: '0550 23 61 14',
    isNewPatient: false,
    defaultPlan: 'Contrôle'
  },
  {
    id: 'p-mehdi',
    fullName: 'Mehdi Aït Ali',
    phone: '0662 11 90 33',
    isNewPatient: false,
    defaultPlan: 'Prothèse fixe'
  }
]

export const INITIAL_APPOINTMENTS: AgendaAppointment[] = [
  {
    id: 'apt-sam21-amine',
    patientName: 'Amine Rahmani',
    phone: '0553 41 20 88',
    reason: 'Contrôle',
    dateIso: '2026-11-21',
    time: '09:30',
    shift: 'MORNING_4H',
    status: 'COMPLETED',
    isNewPatient: false
  },
  {
    id: 'apt-lun23-samir',
    patientName: 'Samir Kaci',
    phone: '0554 66 19 04',
    reason: 'Soins conservateurs',
    dateIso: '2026-11-23',
    time: '08:00',
    shift: 'MORNING_4H',
    status: 'COMPLETED',
    isNewPatient: false
  },
  {
    id: 'apt-mar24-amina',
    patientName: 'Amina Hamdi',
    phone: '0550 23 61 14',
    reason: 'Contrôle',
    dateIso: '2026-11-24',
    time: '13:00',
    shift: 'AFTERNOON_3H',
    status: 'COMPLETED',
    isNewPatient: false
  },
  {
    id: 'apt-mer25-rachid',
    patientId: 'p-rachid',
    patientName: 'Rachid Kaci',
    phone: '0551 18 90 22',
    reason: 'Soins conservateurs',
    dateIso: '2026-11-25',
    time: '10:00',
    shift: 'MORNING_4H',
    status: 'ARRIVED',
    isNewPatient: false,
    medicalAlert: 'Anamnèse · Hypertension',
    planLabel: 'Soins conservateurs · séance 2/3'
  },
  {
    id: 'apt-mer25-nadia',
    patientId: 'q-nadia',
    patientName: 'Nadia Mansouri',
    phone: '0661 98 76 54',
    reason: 'Consultation',
    dateIso: '2026-11-25',
    time: '10:15',
    shift: 'MORNING_4H',
    status: 'ARRIVED',
    isNewPatient: true
  },
  {
    id: 'apt-mer25-lina',
    patientId: 'q-lina',
    patientName: 'Lina Boudiaf',
    phone: '0551 44 19 82',
    reason: 'Soins conservateurs',
    dateIso: '2026-11-25',
    time: '10:30',
    shift: 'MORNING_4H',
    status: 'ARRIVED',
    isNewPatient: false
  },
  {
    id: 'apt-mer25-sofia',
    patientId: 'q-sofia',
    patientName: 'Sofia Amrani',
    phone: '0770 88 12 45',
    reason: 'Contrôle',
    dateIso: '2026-11-25',
    time: '11:00',
    shift: 'MORNING_4H',
    status: 'ARRIVED',
    isNewPatient: false,
    planId: 'plan-sofia',
    planLabel: 'Contrôle · séance 3/4'
  },
  {
    id: 'apt-mer25-mehdi',
    patientId: 'q-mehdi',
    patientName: 'Mehdi Aït Ali',
    phone: '0662 11 90 33',
    reason: 'Prothèse fixe',
    dateIso: '2026-11-25',
    time: '11:15',
    shift: 'MORNING_4H',
    status: 'CONFIRMED',
    isNewPatient: false,
    confirmedBy: 'Yasmine Haddad',
    confirmedAtLabel: '24/11/2026 à 16:40'
  },
  {
    id: 'apt-mer25-samir',
    patientId: 'q-samir',
    patientName: 'Samir Mekki',
    phone: '0554 76 30 09',
    reason: 'Prothèse fixe',
    dateIso: '2026-11-25',
    time: '13:30',
    shift: 'AFTERNOON_3H',
    status: 'CONFIRMED',
    isNewPatient: false,
    confirmedBy: 'Yasmine Haddad',
    confirmedAtLabel: '24/11/2026 à 17:05'
  },
  {
    id: 'apt-jeu26-hocine',
    patientName: 'Hocine Meziani',
    phone: '0552 10 44 12',
    reason: 'Consultation · Nouveau patient',
    dateIso: '2026-11-26',
    time: '08:30',
    shift: 'MORNING_4H',
    status: 'CONFIRMED',
    isNewPatient: true,
    confirmedBy: 'Yasmine Haddad',
    confirmedAtLabel: '25/11/2026 à 09:18'
  },
  {
    id: 'apt-jeu26-fatiha',
    patientName: 'Fatiha Bensalem',
    phone: '0661 28 33 70',
    reason: 'Soins conservateurs',
    dateIso: '2026-11-26',
    time: '09:30',
    shift: 'MORNING_4H',
    status: 'CONFIRMED',
    isNewPatient: false,
    confirmedBy: 'Yasmine Haddad',
    confirmedAtLabel: '25/11/2026 à 09:24'
  },
  {
    id: 'apt-jeu26-karim',
    patientName: 'Karim Zerrouki',
    phone: '0771 54 09 18',
    reason: 'Contrôle',
    dateIso: '2026-11-26',
    time: '11:00',
    shift: 'MORNING_4H',
    status: 'BOOKED',
    isNewPatient: false
  }
]

export const INITIAL_WAITLIST_REQUESTS: WaitlistRequest[] = [
  {
    id: 'wl-1',
    patientName: 'Lina Aït Ali',
    phone: '0661 38 29 47',
    requestLabel: 'Un rendez-vous plus tôt',
    lastContactDate: '20/11/2026'
  },
  {
    id: 'wl-2',
    patientName: 'Yacine Boudiaf',
    phone: '0551 77 45 10',
    requestLabel: 'Disponibilité le matin',
    lastContactDate: '21/11/2026'
  },
  {
    id: 'wl-3',
    patientName: 'Amina Hamdi',
    phone: '0550 23 61 14',
    requestLabel: 'Disponibilité l’après-midi',
    lastContactDate: '22/11/2026'
  }
]

export const INITIAL_SESSION_PLANS: TreatmentSessionPlan[] = [
  {
    id: 'plan-sofia',
    patientName: 'Sofia Amrani',
    phone: '0770 88 12 45',
    treatmentTitle: 'Contrôle',
    totalSessions: 4,
    sessions: [
      {
        id: 'ps-1',
        sessionNumber: 1,
        label: 'Séance 1',
        dateDisplay: '28/10/2026',
        status: 'COMPLETED'
      },
      {
        id: 'ps-2',
        sessionNumber: 2,
        label: 'Séance 2',
        dateDisplay: '12/11/2026',
        status: 'COMPLETED'
      },
      {
        id: 'ps-3',
        sessionNumber: 3,
        label: 'Séance 3',
        dateDisplay: '25/11/2026',
        status: 'ARRIVED',
        appointmentId: 'apt-mer25-sofia'
      },
      {
        id: 'ps-4',
        sessionNumber: 4,
        label: 'Séance 4',
        dateDisplay: 'À saisir manuellement',
        status: 'PENDING_MANUAL'
      }
    ]
  },
  {
    id: 'plan-lina',
    patientName: 'Lina Aït Ali',
    phone: '0661 38 29 47',
    treatmentTitle: 'Soins conservateurs',
    totalSessions: 3,
    sessions: [
      {
        id: 'pl-1',
        sessionNumber: 1,
        label: 'Séance 1',
        dateDisplay: 'À saisir manuellement',
        status: 'PENDING_MANUAL'
      },
      {
        id: 'pl-2',
        sessionNumber: 2,
        label: 'Séance 2',
        dateDisplay: 'À saisir manuellement',
        status: 'PENDING_MANUAL'
      },
      {
        id: 'pl-3',
        sessionNumber: 3,
        label: 'Séance 3',
        dateDisplay: 'À saisir manuellement',
        status: 'PENDING_MANUAL'
      }
    ]
  }
]

export const INITIAL_CLINIC_CLOSURES: ClinicClosurePeriod[] = [
  {
    id: 'closure-nov-dec-2026',
    title: 'Congé annuel du cabinet',
    startDateIso: '2026-11-30',
    endDateIso: '2026-12-03',
    startDisplay: '30/11',
    endDisplay: '03/12/2026',
    reopenDisplay: 'Reprise le samedi 05/12 à 08:00',
    items: [
      {
        id: 'cl-1',
        patientName: 'Yacine Boudiaf',
        phone: '0551 77 45 10',
        initialDateDisplay: '30/11/2026',
        initialDateIso: '2026-11-30',
        notified: false
      },
      {
        id: 'cl-2',
        patientName: 'Sofia Aït Ali',
        phone: '0770 88 12 45',
        initialDateDisplay: '30/11/2026',
        initialDateIso: '2026-11-30',
        notified: false
      },
      {
        id: 'cl-3',
        patientName: 'Amine Rahmani',
        phone: '0553 41 20 88',
        initialDateDisplay: '01/12/2026',
        initialDateIso: '2026-12-01',
        notified: false
      },
      {
        id: 'cl-4',
        patientName: 'Samir Kaci',
        phone: '0554 66 19 04',
        initialDateDisplay: '01/12/2026',
        initialDateIso: '2026-12-01',
        notified: false
      },
      {
        id: 'cl-5',
        patientName: 'Lina Aït Ali',
        phone: '0661 38 29 47',
        initialDateDisplay: '02/12/2026',
        initialDateIso: '2026-12-02',
        notified: false
      },
      {
        id: 'cl-6',
        patientName: 'Mehdi Aït Ali',
        phone: '0662 11 90 33',
        initialDateDisplay: '03/12/2026',
        initialDateIso: '2026-12-03',
        notified: false
      }
    ]
  }
]
