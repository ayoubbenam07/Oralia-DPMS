import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { TOKEN_KEY } from '../api/client'
import { staffLogin } from '../api/auth.api'
import { DEV_PERSONAS } from '../data/clinicMockData'
import {
  clearSessionCrashFlag,
  markSessionActiveForCrashDetection,
  wasUncleanShutdown
} from '../lib/accessSettings'
import type { LoginRequest, StaffRole, StaffUser } from '../types/auth'
import type { DevPersona } from '../types/clinic'

const USER_KEY = 'oralia_staff_user'
const DEV_ROLE_KEY = 'oralia_dev_role'
const DEV_TOKEN = 'dev-bypass-token'

/**
 * Dev bypass is strictly impossible in production builds and gated by VITE_DEV_BYPASS.
 */
const DEV_BYPASS_ALLOWED = import.meta.env.DEV && import.meta.env.VITE_DEV_BYPASS !== 'false'

interface AuthContextValue {
  user: StaffUser | null
  persona: DevPersona
  token: string | null
  isAuthenticated: boolean
  isDevBypass: boolean
  isLocked: boolean
  needsRecoveryCheck: boolean
  dismissRecoveryCheck: () => void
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
  const [devBypassActive, setDevBypassActive] = useState<boolean>(() => DEV_BYPASS_ALLOWED)
  const [devRole, setDevRole] = useState<StaffRole>(readInitialDevRole)
  const [isLocked, setIsLocked] = useState<boolean>(false)
  const [needsRecoveryCheck, setNeedsRecoveryCheck] = useState<boolean>(() => wasUncleanShutdown())

  const [token, setToken] = useState<string | null>(() => {
    const stored = localStorage.getItem(TOKEN_KEY)
    if (stored) return stored
    return DEV_BYPASS_ALLOWED ? DEV_TOKEN : null
  })
  const [user, setUser] = useState<StaffUser | null>(() => {
    const stored = readStoredUser()
    if (stored) return stored
    return DEV_BYPASS_ALLOWED ? DEV_PERSONAS[readInitialDevRole()] : null
  })

  const activeUser: StaffUser | null =
    DEV_BYPASS_ALLOWED && devBypassActive ? DEV_PERSONAS[devRole] : user

  const isAuthenticated = Boolean((DEV_BYPASS_ALLOWED && devBypassActive) || (token && user))

  useEffect(() => {
    if (!isAuthenticated) return
    markSessionActiveForCrashDetection()
    const handleBeforeUnload = (): void => {
      clearSessionCrashFlag()
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [isAuthenticated])

  const persona: DevPersona =
    activeUser && activeUser.role in DEV_PERSONAS
      ? { ...DEV_PERSONAS[activeUser.role], ...activeUser }
      : DEV_PERSONAS.DENTIST

  const login = useCallback(async (credentials: LoginRequest): Promise<void> => {
    const data = await staffLogin(credentials)
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(USER_KEY, JSON.stringify(data.user))
    setDevBypassActive(false)
    setIsLocked(false)
    setToken(data.token)
    setUser(data.user)
  }, [])

  const logout = useCallback((): void => {
    clearSessionCrashFlag()
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setDevBypassActive(false)
    setIsLocked(false)
    setToken(null)
    setUser(null)
  }, [])

  const lockSession = useCallback((): void => {
    setIsLocked(true)
  }, [])

  const unlockSession = useCallback((): void => {
    setIsLocked(false)
  }, [])

  const dismissRecoveryCheck = useCallback((): void => {
    clearSessionCrashFlag()
    setNeedsRecoveryCheck(false)
  }, [])

  const switchDevRole = useCallback((role: StaffRole): void => {
    if (!DEV_BYPASS_ALLOWED) return
    localStorage.setItem(DEV_ROLE_KEY, role)
    setDevRole(role)
    setDevBypassActive(true)
    setIsLocked(false)
    setToken(DEV_TOKEN)
    setUser(DEV_PERSONAS[role])
  }, [])

  const enterDevBypass = useCallback(
    (role?: StaffRole): void => {
      if (!DEV_BYPASS_ALLOWED) return
      switchDevRole(role ?? devRole)
    },
    [devRole, switchDevRole]
  )

  return (
    <AuthContext.Provider
      value={{
        user: activeUser,
        persona,
        token: DEV_BYPASS_ALLOWED && devBypassActive ? DEV_TOKEN : token,
        isAuthenticated,
        isDevBypass: DEV_BYPASS_ALLOWED && devBypassActive,
        isLocked,
        needsRecoveryCheck,
        dismissRecoveryCheck,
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
