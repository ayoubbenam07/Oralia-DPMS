import { apiClient } from './client'
import { INITIAL_QUEUE, QUEUE_TIMELINE_TODAY } from '../data/clinicMockData'
import type { QueuePatient, QueueTimelineEntry } from '../types/clinic'

const USE_MOCK_QUEUE_ADAPTER = import.meta.env.VITE_USE_MOCK_QUEUE !== 'false'

export type BackendQueueStatus =
  'WAITING_IN_CLINIC' | 'STEPPED_OUT' | 'CALLED_BACK' | 'IN_CHAIR' | 'DONE'

export interface CheckInPayload {
  patientId?: string
  patientName: string
  phone: string
  reason?: string
  noSmartphone: boolean
  isWalkIn: boolean
  isEmergency?: boolean
  isNewPatientPriority?: boolean
  estimatedDurationMins?: number
}

export interface EmergencyCheckInPayload {
  patientId?: string
  patientName: string
  reason: string
  validatedBy: string
  estimatedDurationMins?: number
}

export interface ReorderQueuePayload {
  items: Array<{ id: string; queuePosition: number }>
}

export interface CallbackPayload {
  queueItemId: string
  outcome: string
}

interface RawBackendQueueItem {
  id: string
  queuePosition: number
  isEmergency: boolean
  isNewPatientPriority: boolean
  estimatedDurationMins: number
  status: BackendQueueStatus
  arrivedAt?: string
  enteredChairAt?: string | null
  completedAt?: string | null
  patient: {
    id: string
    surname: string
    firstName: string
    telephone: string
    isNewPatient: boolean
  }
  appointment?: {
    reason?: string
    workCategory?: string
  } | null
}

function mapBackendStatus(status: BackendQueueStatus): QueuePatient['status'] {
  switch (status) {
    case 'STEPPED_OUT':
      return 'LEFT'
    case 'CALLED_BACK':
      return 'CALLED_BACK'
    case 'IN_CHAIR':
      return 'IN_CHAIR'
    case 'DONE':
      return 'COMPLETED'
    case 'WAITING_IN_CLINIC':
    default:
      return 'WAITING'
  }
}

function mapBackendItem(item: RawBackendQueueItem, index: number): QueuePatient {
  const firstName = item.patient.firstName ?? ''
  const surname = item.patient.surname ?? ''
  const fullName = `${firstName} ${surname}`.trim()
  const initials = `${firstName[0] ?? 'P'}${surname[0] ?? ''}`.toUpperCase()
  const estimatedMinutes = (index + 1) * (item.estimatedDurationMins || 18)

  return {
    id: item.id,
    ticketNumber: item.isEmergency ? `U-00${index + 1}` : `A-0${14 + index}`,
    fullName,
    initials,
    reason: item.isEmergency
      ? 'Urgence · Douleur aiguë'
      : (item.appointment?.reason ?? 'Consultation'),
    dossierId: item.patient.id,
    phone: item.patient.telephone,
    isNewPatient: item.patient.isNewPatient || item.isNewPatientPriority,
    isEmergency: item.isEmergency,
    status: mapBackendStatus(item.status),
    waitLabel: item.isEmergency ? 'Prioritaire' : `≈ ${estimatedMinutes} min`,
    estimatedMinutes,
    avatarTone: item.isEmergency
      ? 'amber'
      : item.patient.isNewPatient
        ? 'violet'
        : item.status === 'STEPPED_OUT'
          ? 'amber'
          : 'teal'
  }
}

export async function getTodayQueueApi(): Promise<QueuePatient[]> {
  if (USE_MOCK_QUEUE_ADAPTER) {
    await new Promise((resolve) => window.setTimeout(resolve, 140))
    return INITIAL_QUEUE
  }
  const { data } = await apiClient.get<RawBackendQueueItem[]>('/queue/today')
  return data.map(mapBackendItem)
}

export async function getQueueTimelineApi(): Promise<QueueTimelineEntry[]> {
  if (USE_MOCK_QUEUE_ADAPTER) {
    return QUEUE_TIMELINE_TODAY
  }
  const { data } = await apiClient.get<RawBackendQueueItem[]>('/queue/today')
  return data.map((item) => ({
    id: item.id,
    patientName: `${item.patient.firstName} ${item.patient.surname}`.trim(),
    arrivedAt: item.arrivedAt ? item.arrivedAt.slice(11, 16) : '—',
    inChairAt: item.enteredChairAt ? item.enteredChairAt.slice(11, 16) : '—',
    exitedAt: item.completedAt ? item.completedAt.slice(11, 16) : '—',
    status:
      item.status === 'DONE' ? 'COMPLETED' : item.status === 'IN_CHAIR' ? 'IN_CHAIR' : 'WAITING'
  }))
}

export async function checkInQueuePatientApi(payload: CheckInPayload): Promise<{ ok: boolean }> {
  if (USE_MOCK_QUEUE_ADAPTER) {
    return { ok: true }
  }
  await apiClient.post('/queue/check-in', {
    patientId: payload.patientId,
    isEmergency: Boolean(payload.isEmergency),
    isNewPatientPriority: Boolean(payload.isNewPatientPriority),
    estimatedDurationMins: payload.estimatedDurationMins ?? 18
  })
  return { ok: true }
}

export async function insertEmergencyQueueApi(
  payload: EmergencyCheckInPayload
): Promise<{ ok: boolean }> {
  if (USE_MOCK_QUEUE_ADAPTER) {
    return { ok: true }
  }
  await apiClient.post('/queue/emergency', {
    patientId: payload.patientId,
    isEmergency: true,
    estimatedDurationMins: payload.estimatedDurationMins ?? 18
  })
  return { ok: true }
}

export async function reorderQueueApi(payload: ReorderQueuePayload): Promise<{ ok: boolean }> {
  if (USE_MOCK_QUEUE_ADAPTER) {
    return { ok: true }
  }
  await apiClient.patch('/queue/reorder', payload)
  return { ok: true }
}

export async function stepOutQueuePatientApi(queueItemId: string): Promise<{ ok: boolean }> {
  if (USE_MOCK_QUEUE_ADAPTER) {
    return { ok: true }
  }
  await apiClient.patch(`/queue/${queueItemId}/step-out`)
  return { ok: true }
}

export async function callbackQueuePatientApi(payload: CallbackPayload): Promise<{ ok: boolean }> {
  if (USE_MOCK_QUEUE_ADAPTER) {
    return { ok: true }
  }
  await apiClient.post(`/queue/${payload.queueItemId}/callback`, { outcome: payload.outcome })
  return { ok: true }
}

export async function updateQueueStatusApi(
  queueItemId: string,
  status: BackendQueueStatus
): Promise<{ ok: boolean }> {
  if (USE_MOCK_QUEUE_ADAPTER) {
    return { ok: true }
  }
  await apiClient.patch(`/queue/${queueItemId}/status`, { status })
  return { ok: true }
}
