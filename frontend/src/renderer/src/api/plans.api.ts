import { apiClient } from './client'

export type EstimateStatus =
  'DRAFT' | 'PRESENTED' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN' | 'EXPIRED'
export interface EstimateVersion {
  id: string
  version: number
  workCategory: string
  description: string
  totalPriceDA: number
  presentedAt: string | null
}
export interface TreatmentEstimate {
  id: string
  patientId: string
  patientName: string
  status: EstimateStatus
  createdAt: string
  presentedAt: string | null
  acceptedAt: string | null
  currentVersion: EstimateVersion | null
  versionCount: number
}
export interface EstimatesResult {
  presentedCount: number
  acceptedCount: number
  acceptancePercentage: number
  estimates: TreatmentEstimate[]
}
export interface PlanAct {
  id: string
  name: string
  category: string
  tariffDA: number
}
export interface CareSheetResult {
  id: string
  actName: string
  actCategory: string
  sessionDate: string
  organism: string
  snapshot: Record<string, string>
  createdAt: string
}

export async function getEstimates(from: string, to: string): Promise<EstimatesResult> {
  const { data } = await apiClient.get<EstimatesResult>('/plans/estimates', {
    params: { from, to }
  })
  return data
}
export async function createEstimate(input: {
  patientId: string
  workCategory: string
  description: string
  totalPriceDA: number
}): Promise<void> {
  await apiClient.post('/plans/estimates', input)
}
export async function transitionEstimate(id: string, status: string): Promise<void> {
  await apiClient.patch(`/plans/estimates/${id}/status`, { status })
}
export async function getPlanActs(): Promise<PlanAct[]> {
  const { data } = await apiClient.get<PlanAct[]>('/plans/acts')
  return data
}
export async function createCareSheet(input: {
  patientId: string
  actId: string
  sessionDate: string
  organism: string
}): Promise<CareSheetResult> {
  const { data } = await apiClient.post<CareSheetResult>('/plans/care-sheets', input)
  return data
}
