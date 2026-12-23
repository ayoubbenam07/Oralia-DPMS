import { apiClient } from './client'
import type { LoginRequest, LoginResponse } from '../types/auth'

export async function staffLogin(credentials: LoginRequest): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>('/auth/staff/login', credentials)
  return data
}
