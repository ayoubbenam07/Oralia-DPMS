import type {
  BirthdayPatient,
  CommunicationLogEntry,
  FollowUpPatient,
  MessageTemplate,
  SatisfactionFeedback,
  TargetedCampaign
} from '../types/reminders'

export const INITIAL_FOLLOW_UP_PATIENTS: FollowUpPatient[] = [
  {
    id: 'fu-1',
    patientId: 'p-karim',
    patientName: 'Karim Benali',
    phone: '0555 12 34 56',
    lastVisitDate: '12/05/2026',
    elapsedLabel: 'il y a 6 mois',
    treatmentLabel: 'Implants · séance 2/4',
    isSuspended: true,
    status: 'TO_CONTACT'
  },
  {
    id: 'fu-2',
    patientId: 'p-amina',
    patientName: 'Amina Hamdi',
    phone: '0661 45 89 12',
    lastVisitDate: '14/06/2026',
    elapsedLabel: 'il y a 5 mois',
    treatmentLabel: 'Prothèse amovible · 3/5',
    status: 'TO_CONTACT'
  },
  {
    id: 'fu-3',
    patientId: 'p-lina',
    patientName: 'Lina Aït Ali',
    phone: '0770 23 67 90',
    lastVisitDate: '02/09/2026',
    elapsedLabel: 'il y a 3 mois',
    treatmentLabel: 'Soins conservateurs · 1/3',
    status: 'TO_CONTACT'
  },
  {
    id: 'fu-4',
    patientId: 'p-sofiane',
    patientName: 'Sofiane Boudiaf',
    phone: '0550 88 14 27',
    lastVisitDate: '20/04/2026',
    elapsedLabel: 'il y a 7 mois',
    treatmentLabel: 'Contrôle annuel · détartrage',
    status: 'CALLED'
  },
  {
    id: 'fu-5',
    patientId: 'p-yasmine',
    patientName: 'Yasmine Khelifi',
    phone: '0663 91 02 44',
    lastVisitDate: '05/07/2026',
    elapsedLabel: 'il y a 4 mois',
    treatmentLabel: 'Orthodontie · suivi trimestriel',
    status: 'APPOINTMENT_PROPOSED'
  }
]

export const LOST_TO_FOLLOW_UP_TOTAL = 23

export const INITIAL_MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: 'tpl-1',
    name: 'Rappel de rendez-vous',
    usage: 'La veille du rendez-vous',
    channel: 'SMS',
    body: 'Bonjour {prenom}, le Cabinet Dentaire Dr. Benali vous rappelle votre rendez-vous de demain à {heure}. Merci de nous confirmer par téléphone au 026 93 12 45.',
    updatedAt: '20/11/2026'
  },
  {
    id: 'tpl-2',
    name: 'Confirmation',
    usage: 'Après un rendez-vous fixé',
    channel: 'SMS',
    body: 'Bonjour {prenom}, votre rendez-vous au Cabinet Dr. Benali est confirmé pour le {date} à {heure}. À bientôt.',
    updatedAt: '18/11/2026'
  },
  {
    id: 'tpl-3',
    name: 'Fermeture du cabinet',
    usage: 'Informer les patients concernés',
    channel: 'WHATSAPP',
    body: 'Information : le Cabinet Dentaire Dr. Benali sera fermé du {date_debut} au {date_fin}. Nous restons joignables dès la réouverture.',
    updatedAt: '15/11/2026'
  },
  {
    id: 'tpl-4',
    name: 'Reprise de contact',
    usage: 'Relancer sans annoncer de date',
    channel: 'APPEL',
    body: 'Bonjour {prenom}, nous faisons suite à votre dernier passage au cabinet. N’hésitez pas à nous recontacter lorsque vous souhaitez planifier la suite de votre suivi.',
    updatedAt: '12/11/2026'
  },
  {
    id: 'tpl-5',
    name: 'Anniversaire',
    usage: 'Message de courtoisie',
    channel: 'SMS',
    body: 'Joyeux anniversaire {prenom} ! Toute l’équipe du Cabinet Dentaire Dr. Benali vous souhaite une excellente journée et une bonne santé.',
    updatedAt: '05/11/2026'
  }
]

export const INITIAL_COMMUNICATION_LOG: CommunicationLogEntry[] = [
  {
    id: 'log-1',
    patientName: 'Hocine Meziani',
    dateLabel: '25/11/2026 · 09:18',
    channel: 'APPEL',
    result: 'RDV_CONFIRME',
    note: 'Rendez-vous de jeudi 08:30 confirmé.'
  },
  {
    id: 'log-2',
    patientName: 'Fatiha Bensalem',
    dateLabel: '25/11/2026 · 09:25',
    channel: 'SMS',
    result: 'RAPPEL_ENVOYE',
    note: 'Rappel envoyé pour le créneau 09:30.'
  },
  {
    id: 'log-3',
    patientName: 'Karim Zerrouki',
    dateLabel: '25/11/2026 · 09:31',
    channel: 'APPEL',
    result: 'SANS_REPONSE',
    note: 'Boîte vocale atteinte, nouvel essai prévu.'
  },
  {
    id: 'log-4',
    patientName: 'Meriem Haddad',
    dateLabel: '25/11/2026 · 09:42',
    channel: 'APPEL',
    result: 'RDV_CONFIRME',
    note: 'Confirmation directe.'
  },
  {
    id: 'log-5',
    patientName: 'Nabil Ouali',
    dateLabel: '25/11/2026 · 09:55',
    channel: 'SMS',
    result: 'RAPPEL_ENVOYE'
  },
  {
    id: 'log-6',
    patientName: 'Lina Aït Ali',
    dateLabel: '25/11/2026 · 10:15',
    channel: 'APPEL',
    result: 'A_RAPPELER',
    note: 'Souhaite être rappelée en fin de journée.'
  }
]

export const INITIAL_CAMPAIGNS: TargetedCampaign[] = [
  {
    id: 'camp-1',
    title: 'Dernier détartrage il y a plus de 12 mois',
    audienceLabel: '17 patients avec consentement enregistré',
    eligibleCount: 17,
    channel: 'SMS',
    messagePreview:
      'Bonjour {prenom}, cela fait plus d’un an depuis votre dernier détartrage au Cabinet Dr. Benali. Contactez-nous si vous souhaitez organiser un contrôle.',
    status: 'READY',
    createdAt: '24/11/2026'
  },
  {
    id: 'camp-2',
    title: 'Rappel préventif contrôle annuel',
    audienceLabel: '11 patients avec consentement enregistré',
    eligibleCount: 11,
    channel: 'WHATSAPP',
    messagePreview:
      'Bonjour {prenom}, nous vous recommandons un bilan dentaire annuel. L’équipe du cabinet reste à votre disposition.',
    status: 'DRAFT',
    createdAt: '19/11/2026'
  }
]

export const SATISFACTION_SUMMARY = {
  npsScore: 62,
  responsesCount: 29,
  periodLabel: '90 jours'
}

export const INITIAL_SATISFACTION_FEEDBACK: SatisfactionFeedback[] = [
  {
    id: 'sat-1',
    dateLabel: '24/11/2026',
    patientName: 'Hocine Meziani',
    comment: '« L’accueil a pris le temps de m’expliquer. »',
    score: 10,
    tag: 'Accueil'
  },
  {
    id: 'sat-2',
    dateLabel: '23/11/2026',
    patientName: 'Fatiha Bensalem',
    comment: '« Peu d’attente et une équipe à l’écoute. »',
    score: 9,
    tag: 'Attente'
  },
  {
    id: 'sat-3',
    dateLabel: '21/11/2026',
    patientName: 'Meriem Haddad',
    comment: '« Les consignes après le soin sont très claires. »',
    score: 9,
    tag: 'Suivi'
  }
]

export const INITIAL_BIRTHDAY_PATIENTS: BirthdayPatient[] = [
  {
    id: 'bd-1',
    patientName: 'Amina Hamdi',
    birthDayLabel: '23/11',
    phone: '0661 45 89 12',
    consentRecorded: true,
    greetingSent: false
  },
  {
    id: 'bd-2',
    patientName: 'Samir Mekki',
    birthDayLabel: '25/11',
    phone: '0552 30 41 78',
    consentRecorded: false,
    greetingSent: false
  },
  {
    id: 'bd-3',
    patientName: 'Meriem Haddad',
    birthDayLabel: '27/11',
    phone: '0771 66 52 19',
    consentRecorded: true,
    greetingSent: false
  }
]
