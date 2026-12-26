import { apiClient } from './client'

export interface CashCloseResult {
  sessionDate: string
  expectedAmountDA: number
  countedAmountDA: number | null
  varianceDA: number | null
  status: 'OPEN' | 'CLOSED'
}
export interface ExpenseRow {
  id: string
  amountDA: number
  category: 'LABORATOIRE' | 'SALAIRES' | 'FOURNITURES' | 'AUTRES_POSTES'
  description: string
  occurrenceDate: string
  payee: string | null
}
export interface ExpensesResult {
  month: string
  totalDA: number
  categories: Array<{ category: ExpenseRow['category']; totalDA: number }>
  expenses: ExpenseRow[]
}
export interface ProfitabilityResult {
  month: string
  revenueDA: number
  expensesDA: number
  resultDA: number
}
export interface ClinicAct {
  id: string
  name: string
  category: string
  tariffDA: number
  durationMins: number
  sessionCount: number
}
export const expenseCategoryLabels: Record<ExpenseRow['category'], string> = {
  LABORATOIRE: 'Laboratoire',
  SALAIRES: 'Salaires',
  FOURNITURES: 'Fournitures',
  AUTRES_POSTES: 'Autres postes'
}
export const getCashClose = async (sessionDate: string): Promise<CashCloseResult> => {
  const { data } = await apiClient.get<CashCloseResult>('/cashflow/close', {
    params: { sessionDate }
  })
  return data
}
export const closeCash = async (sessionDate: string): Promise<CashCloseResult> => {
  const { data } = await apiClient.post<CashCloseResult>('/cashflow/close', { sessionDate })
  return data
}
export const submitCashCount = async (
  sessionDate: string,
  countedAmountDA: number
): Promise<void> => {
  await apiClient.post('/cashflow/count', { sessionDate, countedAmountDA })
}
export const getExpenses = async (month: string): Promise<ExpensesResult> => {
  const { data } = await apiClient.get<ExpensesResult>('/cashflow/expenses', { params: { month } })
  return data
}
export const addExpense = async (
  input: Omit<ExpenseRow, 'id' | 'payee'> & { payee?: string }
): Promise<void> => {
  await apiClient.post('/cashflow/expenses', input)
}
export const getProfitability = async (month: string): Promise<ProfitabilityResult> => {
  const { data } = await apiClient.get<ProfitabilityResult>('/cashflow/profitability', {
    params: { month }
  })
  return data
}
export const getClinicActs = async (): Promise<ClinicAct[]> => {
  const { data } = await apiClient.get<ClinicAct[]>('/cashflow/acts')
  return data
}
