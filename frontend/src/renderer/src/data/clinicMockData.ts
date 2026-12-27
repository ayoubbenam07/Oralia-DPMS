import type {
  CabinetReminderItem,
  ChairsideSession,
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
  TomorrowReminder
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
