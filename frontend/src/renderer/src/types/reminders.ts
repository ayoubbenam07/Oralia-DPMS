export type FollowUpStatus = 'TO_CONTACT' | 'CALLED' | 'APPOINTMENT_PROPOSED'

export interface FollowUpPatient {
  id: string
  patientId: string
  patientName: string
  phone: string
  lastVisitDate: string
  elapsedLabel: string
  treatmentLabel: string
  isSuspended?: boolean
  status: FollowUpStatus
}

export interface MessageTemplate {
  id: string
  name: string
  usage: string
  channel: 'SMS' | 'WHATSAPP' | 'APPEL'
  body: string
  updatedAt: string
}

export type CommunicationChannel = 'APPEL' | 'SMS' | 'WHATSAPP'

export type CommunicationResult = 'RDV_CONFIRME' | 'RAPPEL_ENVOYE' | 'SANS_REPONSE' | 'A_RAPPELER'

export interface CommunicationLogEntry {
  id: string
  patientName: string
  dateLabel: string
  channel: CommunicationChannel
  result: CommunicationResult
  note?: string
}

export type CampaignStatus = 'DRAFT' | 'READY' | 'SENT'

export interface TargetedCampaign {
  id: string
  title: string
  audienceLabel: string
  eligibleCount: number
  channel: 'SMS' | 'WHATSAPP'
  messagePreview: string
  status: CampaignStatus
  createdAt: string
  sentAt?: string
}

export interface SatisfactionFeedback {
  id: string
  dateLabel: string
  patientName?: string
  comment: string
  score: number
  tag?: string
}

export interface BirthdayPatient {
  id: string
  patientName: string
  birthDayLabel: string
  phone: string
  consentRecorded: boolean
  greetingSent?: boolean
}
