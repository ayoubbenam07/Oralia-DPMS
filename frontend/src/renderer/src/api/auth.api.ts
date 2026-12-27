import { apiClient } from './client'
import { classifyApiError } from '../lib/apiError'
import type { LoginRequest, LoginResponse, StaffUser } from '../types/auth'

const USE_MOCK_ACCESS_ADAPTER = import.meta.env.VITE_USE_MOCK_ACCESS !== 'false'

interface RawStaffLoginResponse {
  token: string
  user?: StaffUser
  staff?: Omit<StaffUser, 'username'> & { username?: string }
}

export async function staffLogin(credentials: LoginRequest): Promise<LoginResponse> {
  const { data } = await apiClient.post<RawStaffLoginResponse>('/auth/staff/login', credentials)
  const rawUser = data.user ?? data.staff
  if (!rawUser) {
    throw new Error('Réponse de connexion invalide')
  }
  return {
    token: data.token,
    user: {
      id: rawUser.id,
      fullName: rawUser.fullName,
      username: rawUser.username ?? credentials.username,
      role: rawUser.role,
      pcStation: rawUser.pcStation
    }
  }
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
  } catch (err) {
    if (classifyApiError(err).kind === 'auth') {
      return false
    }
    throw err
  }
}
