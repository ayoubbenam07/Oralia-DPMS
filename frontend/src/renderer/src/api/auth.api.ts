import { apiClient } from './client'
import type { LoginRequest, LoginResponse } from '../types/auth'

const USE_MOCK_ACCESS_ADAPTER = import.meta.env.VITE_USE_MOCK_ACCESS !== 'false'

export async function staffLogin(credentials: LoginRequest): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>('/auth/staff/login', credentials)
  return data
}

export interface PasswordChangePayload {
  username: string
  newPassword: string
}

/**
 * Sets initial password on A3 first login (mock adapter until backend endpoint lands).
 */
export async function changeInitialPassword(payload: PasswordChangePayload): Promise<void> {
  if (USE_MOCK_ACCESS_ADAPTER) {
    await new Promise((resolve) => window.setTimeout(resolve, 350))
    return
  }
  await apiClient.post('/auth/staff/change-password', payload)
}

/**
 * Logs a password reset request for the Dentist on A2.
 */
export async function requestPasswordReset(username: string): Promise<void> {
  if (USE_MOCK_ACCESS_ADAPTER) {
    await new Promise((resolve) => window.setTimeout(resolve, 300))
    return
  }
  await apiClient.post('/auth/staff/reset-request', { username })
}

/**
 * Verifies password on A4 lock screen (uses staffLogin when real token is active).
 */
export async function verifyUnlockPassword(
  username: string,
  password: string,
  isDevBypass: boolean
): Promise<boolean> {
  if (isDevBypass) {
    return password.trim().length > 0
  }
  try {
    await staffLogin({ username, password })
    return true
  } catch {
    return false
  }
}
