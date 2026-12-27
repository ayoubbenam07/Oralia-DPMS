import { apiClient } from './client'

export interface PatientSearchResult {
  patients: Array<{ id: string; surname: string; firstName: string; telephone: string }>
}
export interface PatientFinanceProfile {
  treatmentPlans: Array<{
    id: string
    workCategory: string
    totalPriceDA: number
    totalPaidDA: number
    remainingBalanceDA: number
    isCompleted: boolean
  }>
}
export interface PaymentRecord {
  id: string
  amountPaidDA: number
  paymentMethod: 'CASH' | 'BARIDI_MOB'
  paymentDate: string
  receipt?: { id: string; number: string; snapshot: Record<string, unknown> }
  reversal?: { id: string } | null
  cancellationRequests?: Array<{ id: string; status: 'PENDING' | 'APPROVED' }>
  treatmentPlan?: { id: string; workCategory: string; remainingBalanceDA: number }
}
export interface PatientPaymentsResult {
  summary: { totalAgreedDA: number; totalPaidDA: number; totalRemainingDA: number }
  payments: PaymentRecord[]
}
export interface CancellationRequest {
  id: string
  reason: string
  createdAt: string
  payment: { amountPaidDA: number; patient: { surname: string; firstName: string } }
  requestedBy: { fullName: string }
}
export interface FinancialVault {
  today: { collectedDA: number; paymentCount: number }
  unpaid: { totalDA: number; planCount: number }
  monthly: Array<{ month: number; totalDA: number }>
}
export interface Receivables {
  totalDA: number
  planCount: number
  bands: Array<{ key: string; totalDA: number; count: number }>
  rows: Array<{
    id: string
    patientName: string
    remainingBalanceDA: number
    ageDays: number
    band: string
  }>
}
export interface ReceiptArchiveRow {
  id: string
  number: string
  snapshot: {
    patientName: string
    planCategory: string
    amountPaidDA: number
    paymentMethod: string
    paymentDate: string
    remainingBalanceDA: number
  }
  issuedAt: string
  payment: {
    amountPaidDA: number
    paymentDate: string
    patient: { surname: string; firstName: string }
  }
}

export async function searchFinancePatients(search: string): Promise<PatientSearchResult> {
  const { data } = await apiClient.get<PatientSearchResult>('/patients', {
    params: { search, page: 1, limit: 12 }
  })
  return data
}
export async function getPatientFinanceProfile(patientId: string): Promise<PatientFinanceProfile> {
  const { data } = await apiClient.get<PatientFinanceProfile>(`/patients/${patientId}`)
  return data
}
export async function getPatientPayments(patientId: string): Promise<PatientPaymentsResult> {
  const { data } = await apiClient.get<PatientPaymentsResult>(`/payments/patient/${patientId}`)
  return data
}
export async function createPayment(
  input: {
    patientId: string
    treatmentPlanId: string
    amountPaidDA: number
  },
  idempotencyKey: string
): Promise<{ payment: PaymentRecord; receipt: PaymentRecord['receipt'] }> {
  const { data } = await apiClient.post(
    '/payments',
    { ...input, paymentMethod: 'CASH' },
    { headers: { 'Idempotency-Key': idempotencyKey } }
  )
  return data
}
export async function requestPaymentCancellation(paymentId: string, reason: string): Promise<void> {
  await apiClient.post(`/payments/${paymentId}/cancellation-requests`, { reason })
}
export async function getCancellationRequests(): Promise<CancellationRequest[]> {
  const { data } = await apiClient.get<CancellationRequest[]>('/payments/cancellation-requests')
  return data
}
export async function reviewPaymentCancellation(
  requestId: string,
  status: 'APPROVED' | 'REJECTED',
  reason: string
): Promise<void> {
  await apiClient.patch(`/payments/cancellation-requests/${requestId}`, { status, reason })
}
export async function getFinancialVault(): Promise<FinancialVault> {
  const { data } = await apiClient.get<FinancialVault>('/payments/vault')
  return data
}
export async function getReceivables(): Promise<Receivables> {
  const { data } = await apiClient.get<Receivables>('/payments/receivables')
  return data
}
export async function getReceiptArchive(search: string): Promise<ReceiptArchiveRow[]> {
  const { data } = await apiClient.get<ReceiptArchiveRow[]>('/payments/receipts', {
    params: { search }
  })
  return data
}
