import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  callbackQueuePatientApi,
  checkInQueuePatientApi,
  getQueueTimelineApi,
  getTodayQueueApi,
  insertEmergencyQueueApi,
  reorderQueueApi,
  stepOutQueuePatientApi,
  updateQueueStatusApi,
  type BackendQueueStatus,
  type CallbackPayload,
  type CheckInPayload,
  type EmergencyCheckInPayload,
  type ReorderQueuePayload
} from '../../api/queue.api'

export const queueQueryKeys = {
  all: ['queue'] as const,
  today: ['queue', 'today'] as const,
  timeline: ['queue', 'timeline'] as const
}

export function useTodayQueueQuery(): ReturnType<typeof useQuery> {
  return useQuery({
    queryKey: queueQueryKeys.today,
    queryFn: getTodayQueueApi
  })
}

export function useQueueTimelineQuery(): ReturnType<typeof useQuery> {
  return useQuery({
    queryKey: queueQueryKeys.timeline,
    queryFn: getQueueTimelineApi
  })
}

export function useCheckInMutation(): ReturnType<
  typeof useMutation<{ ok: boolean }, Error, CheckInPayload>
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: checkInQueuePatientApi,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queueQueryKeys.all })
    }
  })
}

export function useEmergencyMutation(): ReturnType<
  typeof useMutation<{ ok: boolean }, Error, EmergencyCheckInPayload>
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: insertEmergencyQueueApi,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queueQueryKeys.all })
    }
  })
}

export function useReorderQueueMutation(): ReturnType<
  typeof useMutation<{ ok: boolean }, Error, ReorderQueuePayload>
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reorderQueueApi,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queueQueryKeys.all })
    }
  })
}

export function useStepOutMutation(): ReturnType<
  typeof useMutation<{ ok: boolean }, Error, string>
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: stepOutQueuePatientApi,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queueQueryKeys.all })
    }
  })
}

export function useCallbackMutation(): ReturnType<
  typeof useMutation<{ ok: boolean }, Error, CallbackPayload>
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: callbackQueuePatientApi,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queueQueryKeys.all })
    }
  })
}

export function useQueueStatusMutation(): ReturnType<
  typeof useMutation<{ ok: boolean }, Error, { queueItemId: string; status: BackendQueueStatus }>
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ queueItemId, status }) => updateQueueStatusApi(queueItemId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queueQueryKeys.all })
    }
  })
}
