import { apiClient } from './client'

export type ReportKey =
  | 'overview'
  | 'activity'
  | 'acquisition'
  | 'absences'
  | 'revenue'
  | 'receivables'
  | 'estimates'
  | 'retention'
  | 'demographics'
  | 'waiting'
  | 'satisfaction'
  | 'lab-stock'
export interface ReportData {
  reportKey: ReportKey | 'builder'
  period?: { from: string; to: string }
  available: boolean
  message?: string
  [key: string]: unknown
}
export async function getReport(key: ReportKey, from: string, to: string): Promise<ReportData> {
  const { data } = await apiClient.get<ReportData>(`/reports/${key}`, { params: { from, to } })
  return data
}
export async function runReportBuilder(input: {
  from: string
  to: string
  dimension: 'month' | 'category' | 'status'
  measure: 'collections' | 'appointments' | 'newPatients' | 'acceptanceRate'
  chartType: 'bar' | 'line' | 'table'
}): Promise<ReportData> {
  const { data } = await apiClient.post<ReportData>('/reports/builder', input)
  return data
}
