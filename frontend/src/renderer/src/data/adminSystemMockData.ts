import type {
  ActivityLogEntry,
  BackupEntry,
  CareCategoryItem,
  ClinicSettingsState,
  ConsentRuleItem,
  DocumentTemplateItem,
  SystemStatusCard
} from '../types/adminSystem'

export const INITIAL_BACKUPS: BackupEntry[] = [
  {
    id: 'bk-1',
    dateLabel: '25/11/2026',
    timeLabel: '07:00',
    sizeLabel: '148 Mo',
    destination: 'Stockage local sécurisé',
    status: 'SUCCESS'
  },
  {
    id: 'bk-2',
    dateLabel: '24/11/2026',
    timeLabel: '07:00',
    sizeLabel: '146 Mo',
    destination: 'Stockage local sécurisé',
    status: 'SUCCESS'
  },
  {
    id: 'bk-3',
    dateLabel: '23/11/2026',
    timeLabel: '07:00',
    sizeLabel: '144 Mo',
    destination: 'Stockage local sécurisé',
    status: 'SUCCESS'
  },
  {
    id: 'bk-4',
    dateLabel: '22/11/2026',
    timeLabel: '07:00',
    sizeLabel: '143 Mo',
    destination: 'Stockage local sécurisé',
    status: 'SUCCESS'
  },
  {
    id: 'bk-5',
    dateLabel: '21/11/2026',
    timeLabel: '07:00',
    sizeLabel: '141 Mo',
    destination: 'Stockage local sécurisé',
    status: 'SUCCESS'
  },
  {
    id: 'bk-6',
    dateLabel: '20/11/2026',
    timeLabel: '07:00',
    sizeLabel: '140 Mo',
    destination: 'Stockage local sécurisé',
    status: 'SUCCESS'
  },
  {
    id: 'bk-7',
    dateLabel: '19/11/2026',
    timeLabel: '07:00',
    sizeLabel: '139 Mo',
    destination: 'Stockage local sécurisé',
    status: 'SUCCESS'
  }
]

export const SYSTEM_STATUS_CARDS: SystemStatusCard[] = [
  {
    id: 'sys-lan',
    category: 'Réseau local',
    value: 'PC 1 ↔ PC 2',
    statusLabel: 'Synchronisé',
    tone: 'teal',
    detail: 'Les deux postes partagent la même base.'
  },
  {
    id: 'sys-oralia',
    category: 'Lien Oralia',
    value: 'Actif',
    statusLabel: 'Connecté',
    tone: 'teal',
    detail: 'Les jetons d’attente peuvent être transmis.'
  },
  {
    id: 'sys-disk',
    category: 'Stockage local',
    value: '62 Go libres',
    statusLabel: 'Disponible',
    tone: 'teal',
    detail: 'Dernière mesure aujourd’hui à 10:42.'
  }
]

export const INITIAL_ACTIVITY_LOG: ActivityLogEntry[] = [
  {
    id: 'act-1',
    date: '25/11/2026',
    time: '10:42',
    user: 'Sarah Meziane',
    action: 'Enregistrement',
    target: 'Note de séance • #P-0061',
    result: 'Réussi',
    tone: 'teal'
  },
  {
    id: 'act-2',
    date: '25/11/2026',
    time: '10:41',
    user: 'Yasmine Haddad',
    action: 'Modification',
    target: 'Ordre de la file d’attente',
    result: 'Réussi',
    tone: 'teal'
  },
  {
    id: 'act-3',
    date: '25/11/2026',
    time: '10:38',
    user: 'Dr. Amine Benali',
    action: 'Validation',
    target: 'Contre-écriture • #V-0130',
    result: 'Motif consigné',
    tone: 'amber'
  },
  {
    id: 'act-4',
    date: '25/11/2026',
    time: '10:35',
    user: 'Yasmine Haddad',
    action: 'Demande',
    target: 'Annulation • #V-0130',
    result: 'Saisie en double',
    tone: 'amber'
  },
  {
    id: 'act-5',
    date: '25/11/2026',
    time: '09:42',
    user: 'Fatima Cherif',
    action: 'Enregistrement',
    target: 'Cycle n° 2026-1187',
    result: 'Conforme',
    tone: 'teal'
  },
  {
    id: 'act-6',
    date: '25/11/2026',
    time: '08:32',
    user: 'Yasmine Haddad',
    action: 'Création',
    target: 'Nadia Mansouri • #P-0170',
    result: 'Réussi',
    tone: 'teal'
  },
  {
    id: 'act-7',
    date: '25/11/2026',
    time: '08:01',
    user: 'Dr. Amine Benali',
    action: 'Connexion',
    target: 'PC 1',
    result: 'Réussie',
    tone: 'teal'
  },
  {
    id: 'act-8',
    date: '25/11/2026',
    time: '07:00',
    user: 'Système',
    action: 'Sauvegarde',
    target: 'Base locale • 25/11',
    result: 'Réussie',
    tone: 'violet'
  }
]

export const INITIAL_CLINIC_SETTINGS: ClinicSettingsState = {
  morningHours: '08:00 – 12:00',
  afternoonHours: '13:00 – 16:00',
  closedDays: 'Vendredi et dimanche',
  avgSessionMinutes: 18,
  newPatientGoalPct: 40,
  absenceReferencePct: 25
}

export const INITIAL_CARE_CATEGORIES: CareCategoryItem[] = [
  {
    id: 'cat-1',
    category: 'Contrôle',
    noteTemplate: 'Examen et suivi',
    instructionsStatus: 'Disponibles',
    templateBody: 'Examen clinique complet, vérification de l’hygiène et recommandation de suivi.'
  },
  {
    id: 'cat-2',
    category: 'Soins conservateurs',
    noteTemplate: 'Séance de soin',
    instructionsStatus: 'Disponibles',
    templateBody: 'Dent traitée, anesthésie réalisée, obturation effectuée et consignes données.'
  },
  {
    id: 'cat-3',
    category: 'Prothèse fixe',
    noteTemplate: 'Pose et contrôle',
    instructionsStatus: 'Disponibles',
    templateBody: 'Vérification de l’occlusion, ajustement des points de contact et scellement.'
  },
  {
    id: 'cat-4',
    category: 'Prothèse amovible',
    noteTemplate: 'Essayage',
    instructionsStatus: 'Disponibles',
    templateBody: 'Stabilité vérifiée, confort validé avec le patient et prochaine étape planifiée.'
  },
  {
    id: 'cat-5',
    category: 'Parodontologie',
    noteTemplate: 'Suivi parodontal',
    instructionsStatus: 'Disponibles',
    templateBody: 'Détartrage / surfaçage, évaluation gingivale et conseils d’entretien.'
  },
  {
    id: 'cat-6',
    category: 'Chirurgie',
    noteTemplate: 'Suivi postopératoire',
    instructionsStatus: 'Disponibles',
    templateBody: 'Acte réalisé sous anesthésie locale, hémostase vérifiée, ordonnance remise.'
  },
  {
    id: 'cat-7',
    category: 'Implants',
    noteTemplate: 'Suivi implantaire',
    instructionsStatus: 'Disponibles',
    templateBody: 'Contrôle de la cicatrisation et stabilité primaire satisfaisante.'
  },
  {
    id: 'cat-8',
    category: 'Orthopédie dento-faciale',
    noteTemplate: 'Contrôle ODF',
    instructionsStatus: 'Disponibles',
    templateBody: 'Activation effectuée, port des élastiques vérifié, prochain contrôle fixé.'
  },
  {
    id: 'cat-9',
    category: 'Blanchiment',
    noteTemplate: 'Séance de blanchiment',
    instructionsStatus: 'Disponibles',
    templateBody:
      'Protection gingivale en place, teinte de départ relevée, consignes alimentaires remises.'
  }
]

export const INITIAL_DOCUMENT_TEMPLATES: DocumentTemplateItem[] = [
  {
    id: 'doc-1',
    name: 'Ordonnance',
    subtitle: 'En-tête cabinet • Format A5',
    format: 'A5',
    updatedAt: '18/11',
    previewText:
      'Cabinet Dentaire Dr. Amine Benali · Bouira\nPatient : {patient}\nDate : {date}\nPrescription médicale avec contrôle des allergies.'
  },
  {
    id: 'doc-2',
    name: 'Devis de traitement',
    subtitle: 'Totaux et signature • Format A4',
    format: 'A4',
    updatedAt: '17/11',
    previewText:
      'Devis détaillé des actes proposés, durée estimée, montant total en DA et signature du patient.'
  },
  {
    id: 'doc-3',
    name: 'Attestation de présence',
    subtitle: 'Identité et date • Format A5',
    format: 'A5',
    updatedAt: '12/11',
    previewText:
      'Je soussigné Dr. Amine Benali certifie que {patient} s’est présenté(e) au cabinet le {date}.'
  }
]

export const INITIAL_CONSENT_RULES: ConsentRuleItem[] = [
  {
    id: 'cons-1',
    label: 'Jeton de rendez-vous',
    description: 'Permet au patient de suivre sa place sans exposer son identité complète.',
    enabled: true
  },
  {
    id: 'cons-2',
    label: 'Nombre de patients devant',
    description:
      'Information partagée uniquement lorsque le patient dispose d’un consentement actif.',
    enabled: true
  },
  {
    id: 'cons-3',
    label: 'Temps d’attente estimé et appel',
    description: 'Affiche l’état d’appel sans aucune donnée médicale ni financière.',
    enabled: true
  },
  {
    id: 'cons-4',
    label: 'Envoi de rappels / messages',
    description: 'Désactivé par défaut tant que le consentement écrit n’est pas enregistré.',
    enabled: false
  }
]
