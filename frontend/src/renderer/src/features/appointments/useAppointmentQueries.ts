import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createStaffBookingApi,
  getAppointmentsByDateApi,
  getQuotaStatusApi,
  updateAppointmentStatusApi,
  type CreateStaffBookingPayload,
  type QuotaStatusResponse
} from '../../api/appointments.api'
import type { AgendaAppointment } from '../../types/clinic'

export const appointmentQueryKeys = {
  all: ['appointments'] as const,
  byDate: (dateIso: string) => ['appointments', 'date', dateIso] as const,
  quota: (dateIso: string) => ['appointments', 'quota', dateIso] as const
}

export function useAppointmentsByDateQuery(
  dateIso: string
): ReturnType<typeof useQuery<AgendaAppointment[]>> {
  return useQuery({
    queryKey: appointmentQueryKeys.byDate(dateIso),
    queryFn: () => getAppointmentsByDateApi(dateIso)
  })
}

export function useQuotaStatusQuery(
  dateIso: string
): ReturnType<typeof useQuery<QuotaStatusResponse>> {
  return useQuery({
    queryKey: appointmentQueryKeys.quota(dateIso),
    queryFn: () => getQuotaStatusApi(dateIso)
  })
}

export function useCreateStaffBookingMutation(): ReturnType<
  typeof useMutation<{ ok: boolean }, Error, CreateStaffBookingPayload>
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createStaffBookingApi,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: appointmentQueryKeys.all })
    }
  })
}

export function useUpdateAppointmentStatusMutation(): ReturnType<
  typeof useMutation<
    { ok: boolean },
    Error,
    { appointmentId: string; status: 'CHECKED_IN' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED' }
  >
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ appointmentId, status }) => updateAppointmentStatusApi(appointmentId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: appointmentQueryKeys.all })
    }
  })
}
