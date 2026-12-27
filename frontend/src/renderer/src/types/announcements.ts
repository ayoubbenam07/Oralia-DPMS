export type AnnouncementType = 'CLOSURE' | 'HOURS' | 'HEALTH_TIP' | 'INFO'

export interface ClinicAnnouncement {
  id: string
  title: string
  type: AnnouncementType
  periodLabel: string
  resumeLabel?: string
  message: string
  distributionLabel: string
  blocksAgenda: boolean
  pinned?: boolean
  createdAt: string
}

export type HealthContentType = 'HEALTH_TIP' | 'FAQ'

export interface HealthContentItem {
  id: string
  title: string
  type: HealthContentType
  theme: string
  body: string
  published: boolean
}

export type TeamTaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE'

export interface TeamTask {
  id: string
  title: string
  area: string
  assigneeName: string
  status: TeamTaskStatus
  rolesVisible: Array<'DENTIST' | 'INFORMATICIENNE' | 'RECEPTIONIST' | 'ASSISTANT'>
}

export interface InternalMessage {
  id: string
  timeLabel: string
  senderName: string
  senderRoleLabel: string
  message: string
}

export type StaffDayStatus = 'TEAM_PRESENT' | 'CLOSED' | 'CLOSURE'

export interface StaffScheduleDay {
  day: number
  weekdayIndex: number // 0=Sam, 1=Dim, 2=Lun, 3=Mar, 4=Mer, 5=Jeu, 6=Ven
  status: StaffDayStatus
  note?: string
}
