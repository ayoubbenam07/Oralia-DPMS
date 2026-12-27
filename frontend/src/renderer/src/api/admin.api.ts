import { apiClient } from './client'
import type { StaffRole } from '../types/auth'
import type { PermissionMatrix } from '../lib/permissions'

const USE_MOCK_ADMIN_ADAPTER = import.meta.env.VITE_USE_MOCK_ADMIN !== 'false'

export interface StaffAccountRecord {
  id: string
  fullName: string
  username: string
  initials: string
  role: StaffRole
  roleLabel: string
  pcStation: string
  lastAccessLabel: string
  status: 'ACTIVE' | 'DISABLED' | 'LOCKED'
}

export interface CreateStaffPayload {
  fullName: string
  username: string
  role: StaffRole
  pcStation: string
  temporaryPassword: string
}

export interface SecurityPolicySettings {
  idleLockMinutes: number
  maxFailedAttempts: number
  minPasswordLength: number
}

export interface LoginAttemptRecord {
  id: string
  username: string
  station: string
  timestamp: string
  outcome: 'SUCCESS' | 'FAILED' | 'LOCKED'
  detail: string
}

const ACCOUNTS_KEY = 'oralia_admin_accounts_v1'
const SECURITY_KEY = 'oralia_security_policy_v1'

const INITIAL_ACCOUNTS: StaffAccountRecord[] = [
  {
    id: 'staff-dentist-1',
    fullName: 'Dr. Amine Benali',
    username: 'dentist',
    initials: 'AB',
    role: 'DENTIST',
    roleLabel: 'Dentiste',
    pcStation: 'PC 1',
    lastAccessLabel: 'Aujourd’hui, 08:01',
    status: 'ACTIVE'
  },
  {
    id: 'staff-info-1',
    fullName: 'Sarah Meziane',
    username: 'informaticienne',
    initials: 'SM',
    role: 'INFORMATICIENNE',
    roleLabel: 'Informaticienne',
    pcStation: 'PC 1',
    lastAccessLabel: 'Aujourd’hui, 08:05',
    status: 'ACTIVE'
  },
  {
    id: 'staff-rec-1',
    fullName: 'Yasmine Haddad',
    username: 'receptionist',
    initials: 'YH',
    role: 'RECEPTIONIST',
    roleLabel: 'Réceptionniste',
    pcStation: 'PC 2',
    lastAccessLabel: 'Aujourd’hui, 08:04',
    status: 'ACTIVE'
  },
  {
    id: 'staff-asst-1',
    fullName: 'Fatima Cherif',
    username: 'assistant',
    initials: 'FC',
    role: 'ASSISTANT',
    roleLabel: 'Assistante',
    pcStation: 'PC 1',
    lastAccessLabel: 'Aujourd’hui, 08:12',
    status: 'ACTIVE'
  }
]

const ROLE_LABELS: Record<StaffRole, string> = {
  DENTIST: 'Dentiste',
  INFORMATICIENNE: 'Informaticienne',
  RECEPTIONIST: 'Réceptionniste',
  ASSISTANT: 'Assistante'
}

function readMockAccounts(): StaffAccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    return raw ? (JSON.parse(raw) as StaffAccountRecord[]) : INITIAL_ACCOUNTS
  } catch {
    return INITIAL_ACCOUNTS
  }
}

function saveMockAccounts(accounts: StaffAccountRecord[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
  } catch {
    // ignore
  }
}

export async function getStaffAccounts(): Promise<StaffAccountRecord[]> {
  if (USE_MOCK_ADMIN_ADAPTER) {
    return readMockAccounts()
  }
  const { data } = await apiClient.get<StaffAccountRecord[]>('/admin/users')
  return data
}

export async function createStaffAccount(payload: CreateStaffPayload): Promise<StaffAccountRecord> {
  if (USE_MOCK_ADMIN_ADAPTER) {
    const parts = payload.fullName.trim().split(/\s+/).filter(Boolean)
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : payload.fullName.slice(0, 2).toUpperCase()
    const created: StaffAccountRecord = {
      id: `staff-${Date.now()}`,
      fullName: payload.fullName.trim(),
      username: payload.username.trim().toLowerCase(),
      initials,
      role: payload.role,
      roleLabel: ROLE_LABELS[payload.role],
      pcStation: payload.pcStation,
      lastAccessLabel: 'Jamais connecté',
      status: 'ACTIVE'
    }
    const next = [...readMockAccounts(), created]
    saveMockAccounts(next)
    return created
  }
  const { data } = await apiClient.post<StaffAccountRecord>('/admin/users', payload)
  return data
}

export async function toggleStaffAccountStatus(
  id: string,
  nextStatus: 'ACTIVE' | 'DISABLED'
): Promise<StaffAccountRecord[]> {
  if (USE_MOCK_ADMIN_ADAPTER) {
    const next = readMockAccounts().map((acc) =>
      acc.id === id ? { ...acc, status: nextStatus } : acc
    )
    saveMockAccounts(next)
    return next
  }
  await apiClient.patch(`/admin/users/${id}/status`, { status: nextStatus })
  return getStaffAccounts()
}

export async function resetStaffPassword(id: string): Promise<{ temporaryPassword: string }> {
  if (USE_MOCK_ADMIN_ADAPTER) {
    const next = readMockAccounts().map((acc) =>
      acc.id === id && acc.status === 'LOCKED' ? { ...acc, status: 'ACTIVE' as const } : acc
    )
    saveMockAccounts(next)
    return { temporaryPassword: `Oralia-${Math.floor(1000 + Math.random() * 9000)}` }
  }
  const { data } = await apiClient.post<{ temporaryPassword: string }>(
    `/admin/users/${id}/reset-password`
  )
  return data
}

export async function saveRolePermissionsApi(matrix: PermissionMatrix): Promise<PermissionMatrix> {
  if (USE_MOCK_ADMIN_ADAPTER) {
    return matrix
  }
  const { data } = await apiClient.put<PermissionMatrix>('/admin/permissions', matrix)
  return data
}

export function getSecurityPolicy(): SecurityPolicySettings {
  try {
    const raw = localStorage.getItem(SECURITY_KEY)
    if (!raw) {
      return { idleLockMinutes: 5, maxFailedAttempts: 5, minPasswordLength: 12 }
    }
    return JSON.parse(raw) as SecurityPolicySettings
  } catch {
    return { idleLockMinutes: 5, maxFailedAttempts: 5, minPasswordLength: 12 }
  }
}

export async function saveSecurityPolicy(
  policy: SecurityPolicySettings
): Promise<SecurityPolicySettings> {
  if (USE_MOCK_ADMIN_ADAPTER) {
    try {
      localStorage.setItem(SECURITY_KEY, JSON.stringify(policy))
    } catch {
      // ignore
    }
    return policy
  }
  const { data } = await apiClient.put<SecurityPolicySettings>('/admin/security-policy', policy)
  return data
}

export async function getLoginAttemptsLog(): Promise<LoginAttemptRecord[]> {
  if (USE_MOCK_ADMIN_ADAPTER) {
    return [
      {
        id: 'att-1',
        username: 'dentist',
        station: 'PC 1',
        timestamp: 'Aujourd’hui, 08:01',
        outcome: 'SUCCESS',
        detail: 'Session ouverte · Dr. Amine Benali'
      },
      {
        id: 'att-2',
        username: 'receptionist',
        station: 'PC 2',
        timestamp: 'Aujourd’hui, 08:04',
        outcome: 'SUCCESS',
        detail: 'Session ouverte · Yasmine Haddad'
      },
      {
        id: 'att-3',
        username: 'informaticienne',
        station: 'PC 1',
        timestamp: 'Aujourd’hui, 08:05',
        outcome: 'SUCCESS',
        detail: 'Session ouverte · Sarah Meziane'
      },
      {
        id: 'att-4',
        username: 'receptionist',
        station: 'PC 2',
        timestamp: 'Hier, 17:42',
        outcome: 'FAILED',
        detail: 'Mot de passe incorrect (1 essai)'
      }
    ]
  }
  const { data } = await apiClient.get<LoginAttemptRecord[]>('/admin/security/login-attempts')
  return data
}
