import { createContext, useContext, useState, type ReactNode } from 'react'
import { TOKEN_KEY } from '../api/client'
import { staffLogin } from '../api/auth.api'
import { DEV_PERSONAS } from '../data/clinicMockData'
import type { LoginRequest, StaffRole, StaffUser } from '../types/auth'
import type { DevPersona } from '../types/clinic'

const USER_KEY = 'oralia_staff_user'
const DEV_ROLE_KEY = 'oralia_dev_role'
const DEV_TOKEN = 'dev-bypass-token'

interface AuthContextValue {
  user: StaffUser | null
  persona: DevPersona
  token: string | null
  isAuthenticated: boolean
  isDevBypass: boolean
  isLocked: boolean
  login: (credentials: LoginRequest) => Promise<void>
  logout: () => void
  lockSession: () => void
  unlockSession: () => void
  switchDevRole: (role: StaffRole) => void
  enterDevBypass: (role?: StaffRole) => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function readStoredUser(): StaffUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as StaffUser) : null
  } catch {
    return null
  }
}

function readInitialDevRole(): StaffRole {
  try {
    const saved = localStorage.getItem(DEV_ROLE_KEY) as StaffRole | null
    if (saved && saved in DEV_PERSONAS) {
      return saved
    }
  } catch {
    // ignore storage errors
  }
  return 'DENTIST'
}

export function AuthProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const isDevEnv = import.meta.env.DEV

  const [devBypassActive, setDevBypassActive] = useState<boolean>(() => isDevEnv)
  const [devRole, setDevRole] = useState<StaffRole>(readInitialDevRole)
  const [isLocked, setIsLocked] = useState<boolean>(false)

  const [token, setToken] = useState<string | null>(() => {
    const stored = localStorage.getItem(TOKEN_KEY)
    if (stored) return stored
    return isDevEnv ? DEV_TOKEN : null
  })
  const [user, setUser] = useState<StaffUser | null>(() => {
    const stored = readStoredUser()
    if (stored) return stored
    return isDevEnv ? DEV_PERSONAS[readInitialDevRole()] : null
  })

  const activeUser: StaffUser | null = isDevEnv && devBypassActive ? DEV_PERSONAS[devRole] : user

  const persona: DevPersona =
    activeUser && activeUser.role in DEV_PERSONAS
      ? { ...DEV_PERSONAS[activeUser.role], ...activeUser }
      : DEV_PERSONAS.DENTIST

  const login = async (credentials: LoginRequest): Promise<void> => {
    const data = await staffLogin(credentials)
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(USER_KEY, JSON.stringify(data.user))
    setDevBypassActive(false)
    setIsLocked(false)
    setToken(data.token)
    setUser(data.user)
  }

  const logout = (): void => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setDevBypassActive(false)
    setIsLocked(false)
    setToken(null)
    setUser(null)
  }

  const lockSession = (): void => {
    setIsLocked(true)
  }

  const unlockSession = (): void => {
    setIsLocked(false)
  }

  const switchDevRole = (role: StaffRole): void => {
    if (!isDevEnv) return
    localStorage.setItem(DEV_ROLE_KEY, role)
    setDevRole(role)
    setDevBypassActive(true)
    setIsLocked(false)
    setToken(DEV_TOKEN)
    setUser(DEV_PERSONAS[role])
  }

  const enterDevBypass = (role?: StaffRole): void => {
    if (!isDevEnv) return
    const targetRole = role ?? devRole
    switchDevRole(targetRole)
  }

  return (
    <AuthContext.Provider
      value={{
        user: activeUser,
        persona,
        token: isDevEnv && devBypassActive ? DEV_TOKEN : token,
        isAuthenticated: Boolean((isDevEnv && devBypassActive) || (token && user)),
        isDevBypass: isDevEnv && devBypassActive,
        isLocked,
        login,
        logout,
        lockSession,
        unlockSession,
        switchDevRole,
        enterDevBypass
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
