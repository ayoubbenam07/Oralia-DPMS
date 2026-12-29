export interface BackupEntry {
  id: string
  dateLabel: string
  timeLabel: string
  sizeLabel: string
  destination: string
  status: 'SUCCESS' | 'WARNING'
}

export interface SystemStatusCard {
  id: string
  category: string
  value: string
  statusLabel: string
  tone: 'teal' | 'amber' | 'neutral'
  detail: string
}

export interface ActivityLogEntry {
  id: string
  date: string
  time: string
  user: string
  action: string
  target: string
  result: string
  tone: 'teal' | 'amber' | 'violet' | 'neutral'
}

export interface ClinicSettingsState {
  morningHours: string
  afternoonHours: string
  closedDays: string
  avgSessionMinutes: number
  newPatientGoalPct: number
  absenceReferencePct: number
}

export interface CareCategoryItem {
  id: string
  category: string
  noteTemplate: string
  instructionsStatus: 'Disponibles' | 'À compléter'
  templateBody: string
}

export interface DocumentTemplateItem {
  id: string
  name: string
  subtitle: string
  format: 'A4' | 'A5'
  updatedAt: string
  previewText: string
}

export interface ConsentRuleItem {
  id: string
  label: string
  description: string
  enabled: boolean
}
