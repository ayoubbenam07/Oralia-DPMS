export interface UnsavedDraftEntry {
  id: string
  label: string
  route: string
  updatedAt: string
}

const AUTOLOCK_MINUTES_KEY = 'oralia_autolock_minutes'
const SESSION_DIRTY_KEY = 'oralia_session_dirty'
const UNSAVED_DRAFTS_KEY = 'oralia_unsaved_drafts'
const TOUR_SEEN_PREFIX = 'oralia_tour_seen_'
const FIRST_LOGIN_PREFIX = 'oralia_first_login_'
const STATION_KEY = 'oralia_pc_station'

export function getAutoLockMinutes(): number {
  try {
    const raw = localStorage.getItem(AUTOLOCK_MINUTES_KEY)
    const parsed = raw ? Number(raw) : 5
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 60) {
      return parsed
    }
  } catch {
    // ignore storage errors
  }
  return 5
}

export function setAutoLockMinutes(minutes: number): void {
  try {
    localStorage.setItem(AUTOLOCK_MINUTES_KEY, String(Math.max(1, Math.min(60, minutes))))
  } catch {
    // ignore
  }
}

export function getDetectedStation(): string {
  try {
    return localStorage.getItem(STATION_KEY) || 'PC 1'
  } catch {
    return 'PC 1'
  }
}

export function markSessionActiveForCrashDetection(): void {
  try {
    localStorage.setItem(SESSION_DIRTY_KEY, 'true')
  } catch {
    // ignore
  }
}

export function clearSessionCrashFlag(): void {
  try {
    localStorage.removeItem(SESSION_DIRTY_KEY)
  } catch {
    // ignore
  }
}

export function wasUncleanShutdown(): boolean {
  try {
    return localStorage.getItem(SESSION_DIRTY_KEY) === 'true'
  } catch {
    return false
  }
}

export function getUnsavedDrafts(): UnsavedDraftEntry[] {
  try {
    const raw = localStorage.getItem(UNSAVED_DRAFTS_KEY)
    return raw ? (JSON.parse(raw) as UnsavedDraftEntry[]) : []
  } catch {
    return []
  }
}

export function setUnsavedDrafts(drafts: UnsavedDraftEntry[]): void {
  try {
    if (drafts.length === 0) {
      localStorage.removeItem(UNSAVED_DRAFTS_KEY)
    } else {
      localStorage.setItem(UNSAVED_DRAFTS_KEY, JSON.stringify(drafts))
    }
  } catch {
    // ignore
  }
}

export function hasSeenTour(userId: string): boolean {
  try {
    return localStorage.getItem(`${TOUR_SEEN_PREFIX}${userId}`) === 'true'
  } catch {
    return true
  }
}

export function markTourSeen(userId: string): void {
  try {
    localStorage.setItem(`${TOUR_SEEN_PREFIX}${userId}`, 'true')
  } catch {
    // ignore
  }
}

export function resetTourSeen(userId: string): void {
  try {
    localStorage.removeItem(`${TOUR_SEEN_PREFIX}${userId}`)
  } catch {
    // ignore
  }
}

export function needsFirstLoginPassword(username: string): boolean {
  try {
    return localStorage.getItem(`${FIRST_LOGIN_PREFIX}${username}`) === 'required'
  } catch {
    return false
  }
}

export function setFirstLoginPasswordRequired(username: string, required: boolean): void {
  try {
    if (required) {
      localStorage.setItem(`${FIRST_LOGIN_PREFIX}${username}`, 'required')
    } else {
      localStorage.removeItem(`${FIRST_LOGIN_PREFIX}${username}`)
    }
  } catch {
    // ignore
  }
}
