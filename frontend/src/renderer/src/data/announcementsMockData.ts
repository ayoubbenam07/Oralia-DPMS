import type {
  ClinicAnnouncement,
  HealthContentItem,
  InternalMessage,
  StaffScheduleDay,
  TeamTask
} from '../types/announcements'

export const LEAVE_SUMMARY = {
  usedWeeks: 4,
  totalWeeks: 4,
  remainingWeeks: 0
}

export const INITIAL_ANNOUNCEMENTS: ClinicAnnouncement[] = [
  {
    id: 'ann-1',
    title: 'Fermeture exceptionnelle',
    type: 'CLOSURE',
    periodLabel: '30/11–03/12/2026',
    resumeLabel: 'Samedi 05/12 à 08:00',
    message: 'Le cabinet sera exceptionnellement fermé.',
    distributionLabel: 'Épinglée · bloque l’agenda',
    blocksAgenda: true,
    pinned: true,
    createdAt: '24/11/2026'
  },
  {
    id: 'ann-2',
    title: 'Horaires adaptés',
    type: 'HOURS',
    periodLabel: 'Jeudi 26/11 · 08:00–12:00 et 13:00–16:00',
    message: 'Les horaires d’ouverture sont adaptés pour la journée de jeudi.',
    distributionLabel: 'Publiée',
    blocksAgenda: false,
    createdAt: '22/11/2026'
  },
  {
    id: 'ann-3',
    title: 'Votre sourire, au quotidien',
    type: 'HEALTH_TIP',
    periodLabel: 'Depuis le 19/11/2026',
    message: 'Deux brossages par jour et un contrôle annuel préservent votre santé bucco-dentaire.',
    distributionLabel: 'Conseil santé',
    blocksAgenda: false,
    createdAt: '19/11/2026'
  }
]

export const INITIAL_HEALTH_CONTENTS: HealthContentItem[] = [
  {
    id: 'hc-1',
    title: 'Votre sourire, au quotidien',
    type: 'HEALTH_TIP',
    theme: 'Prévention',
    body: 'Brossez vos dents deux fois par jour pendant deux minutes avec une brosse souple et un dentifrice fluoré.',
    published: true
  },
  {
    id: 'hc-2',
    title: 'Avant une première visite',
    type: 'FAQ',
    theme: 'Documents à apporter',
    body: 'Apportez votre pièce d’identité, vos ordonnances récentes et toute radiographie dentaire déjà réalisée.',
    published: false
  },
  {
    id: 'hc-3',
    title: 'Après un soin dentaire',
    type: 'HEALTH_TIP',
    theme: 'Après-soin',
    body: 'Attendez la fin de l’anesthésie avant de manger afin d’éviter toute morsure involontaire.',
    published: false
  },
  {
    id: 'hc-4',
    title: 'Contacter le cabinet',
    type: 'FAQ',
    theme: 'Horaires et urgences',
    body: 'Le cabinet accueille les patients du samedi au jeudi de 08:00 à 17:00. En cas d’urgence, appelez l’accueil.',
    published: false
  }
]

export const INITIAL_TEAM_TASKS: TeamTask[] = [
  {
    id: 'task-1',
    title: 'Préparer les sachets',
    area: 'Salle de soins',
    assigneeName: 'Fatima Cherif',
    status: 'TODO',
    rolesVisible: ['DENTIST', 'INFORMATICIENNE', 'ASSISTANT']
  },
  {
    id: 'task-2',
    title: 'Valider les horaires',
    area: 'Organisation du cabinet',
    assigneeName: 'Dr. Amine Benali',
    status: 'TODO',
    rolesVisible: ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST']
  },
  {
    id: 'task-3',
    title: 'Vérifier l’autoclave',
    area: 'Maintenance',
    assigneeName: 'Fatima Cherif',
    status: 'IN_PROGRESS',
    rolesVisible: ['DENTIST', 'INFORMATICIENNE', 'ASSISTANT']
  },
  {
    id: 'task-4',
    title: 'Vérifier les horaires affichés',
    area: 'Accueil',
    assigneeName: 'Yasmine Haddad',
    status: 'IN_PROGRESS',
    rolesVisible: ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST']
  },
  {
    id: 'task-5',
    title: 'Ranger les instruments',
    area: 'Salle de soins',
    assigneeName: 'Fatima Cherif',
    status: 'DONE',
    rolesVisible: ['DENTIST', 'INFORMATICIENNE', 'ASSISTANT']
  },
  {
    id: 'task-6',
    title: 'Vérifier le matériel de secours',
    area: 'Salle de soins',
    assigneeName: 'Sarah Meziane',
    status: 'DONE',
    rolesVisible: ['DENTIST', 'INFORMATICIENNE', 'ASSISTANT']
  }
]

export const INITIAL_INTERNAL_MESSAGES: InternalMessage[] = [
  {
    id: 'msg-1',
    timeLabel: '10:36',
    senderName: 'Fatima Cherif',
    senderRoleLabel: 'Assistante',
    message: 'Le lot ST-1187-A est prêt pour la salle de soins.'
  },
  {
    id: 'msg-2',
    timeLabel: '10:22',
    senderName: 'Yasmine Haddad',
    senderRoleLabel: 'Réceptionniste',
    message: 'Les horaires de jeudi sont affichés à l’accueil.'
  },
  {
    id: 'msg-3',
    timeLabel: '09:48',
    senderName: 'Sarah Meziane',
    senderRoleLabel: 'Assistante',
    message: 'Les cartouches d’articaïne sont sous le seuil.'
  },
  {
    id: 'msg-4',
    timeLabel: '08:52',
    senderName: 'Dr. Amine Benali',
    senderRoleLabel: 'Dentiste',
    message: 'Merci de vérifier l’affichage avant la fermeture.'
  }
]

// November 2026 starts on Sunday (index 1 in Sam..Ven week)
export const NOVEMBER_2026_SCHEDULE: StaffScheduleDay[] = Array.from({ length: 30 }, (_, idx) => {
  const day = idx + 1
  const weekdayIndex = day % 7 // Nov 1 = Sun (1), Nov 6 = Fri (6), Nov 7 = Sat (0)
  if (day === 30) {
    return {
      day,
      weekdayIndex,
      status: 'CLOSURE',
      note: 'Fermeture'
    }
  }
  if (weekdayIndex === 6) {
    return {
      day,
      weekdayIndex,
      status: 'CLOSED',
      note: 'Fermé'
    }
  }
  return {
    day,
    weekdayIndex,
    status: 'TEAM_PRESENT',
    note: 'Équipe au cabinet'
  }
})
