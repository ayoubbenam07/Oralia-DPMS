import { apiClient } from './client'
import { INITIAL_APPOINTMENTS } from '../data/clinicMockData'
import type { AgendaAppointment, AppointmentShift, AppointmentStatus } from '../types/clinic'

const USE_MOCK_APPOINTMENTS_ADAPTER = import.meta.env.VITE_USE_MOCK_APPOINTMENTS !== 'false'

export interface CreateStaffBookingPayload {
  patientId?: string
  patientName: string
  phone: string
  treatmentPlanId?: string
  planLabel?: string
  dateIso: string
  shift: AppointmentShift
  time: string
  isNewPatientSlot: boolean
  progressNote?: string
}

export interface QuotaStatusResponse {
  dateIso: string
  totalCount: number
  newPatientCount: number
  targetPct: number
  currentPct: number
}

interface RawBackendAppointment {
  id: string
  patientId: string
  treatmentPlanId?: string | null
  appointmentDate: string
  shift: AppointmentShift
  exactSlotTime?: string | null
  isNewPatientSlot: boolean
  progressNote?: string | null
  status: 'BOOKED' | 'CONFIRMED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW'
  patient?: {
    id: string
    firstName: string
    surname: string
    telephone: string
    isNewPatient?: boolean
  }
}

function mapStatusFromBackend(status: RawBackendAppointment['status']): AppointmentStatus {
  if (status === 'CHECKED_IN') return 'ARRIVED'
  return status
}

function mapBackendAppointment(item: RawBackendAppointment): AgendaAppointment {
  const firstName = item.patient?.firstName ?? ''
  const surname = item.patient?.surname ?? ''
  const fullName = `${firstName} ${surname}`.trim() || 'Patient'
  const dateIso = item.appointmentDate.slice(0, 10)
  const time = item.exactSlotTime ? item.exactSlotTime.slice(11, 16) : '09:00'

  return {
    id: item.id,
    patientId: item.patientId,
    patientName: fullName,
    phone: item.patient?.telephone ?? '',
    reason: item.progressNote || 'Consultation',
    dateIso,
    time,
    shift: item.shift,
    status: mapStatusFromBackend(item.status),
    isNewPatient: item.isNewPatientSlot || Boolean(item.patient?.isNewPatient),
    planId: item.treatmentPlanId ?? undefined
  }
}

export async function getAppointmentsByDateApi(dateIso: string): Promise<AgendaAppointment[]> {
  if (USE_MOCK_APPOINTMENTS_ADAPTER) {
    await new Promise((resolve) => window.setTimeout(resolve, 90))
    return INITIAL_APPOINTMENTS.filter((a) => a.dateIso === dateIso)
  }
  const { data } = await apiClient.get<{
    morning?: RawBackendAppointment[]
    afternoon?: RawBackendAppointment[]
  }>('/appointments', { params: { date: dateIso } })
  const combined = [...(data.morning ?? []), ...(data.afternoon ?? [])]
  return combined.map(mapBackendAppointment)
}

export async function getQuotaStatusApi(dateIso: string): Promise<QuotaStatusResponse> {
  if (USE_MOCK_APPOINTMENTS_ADAPTER) {
    return {
      dateIso,
      totalCount: 24,
      newPatientCount: 10,
      targetPct: 40,
      currentPct: 41.7
    }
  }
  const { data } = await apiClient.get<QuotaStatusResponse>('/appointments/quota-status', {
    params: { date: dateIso }
  })
  return data
}

export async function createStaffBookingApi(
  payload: CreateStaffBookingPayload
): Promise<{ ok: boolean }> {
  if (USE_MOCK_APPOINTMENTS_ADAPTER) {
    return { ok: true }
  }
  await apiClient.post('/appointments/staff', {
    patientId: payload.patientId,
    treatmentPlanId: payload.treatmentPlanId,
    appointmentDate: payload.dateIso,
    shift: payload.shift,
    exactSlotTime: `${payload.dateIso}T${payload.time}:00`,
    isNewPatientSlot: payload.isNewPatientSlot,
    progressNote: payload.progressNote
  })
  return { ok: true }
}

export async function updateAppointmentStatusApi(
  appointmentId: string,
  status: 'CHECKED_IN' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED'
): Promise<{ ok: boolean }> {
  if (USE_MOCK_APPOINTMENTS_ADAPTER) {
    return { ok: true }
  }
  await apiClient.patch(`/appointments/${appointmentId}/status`, { status })
  return { ok: true }
}
