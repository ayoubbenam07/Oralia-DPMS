import { useEffect } from 'react'
import { getAutoLockMinutes } from '../lib/accessSettings'

interface UseIdleLockOptions {
  enabled: boolean
  onIdleLock: () => void
}

const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'] as const

/**
 * Automatically locks the active session after configured inactivity (default 5 min)
 * and handles Ctrl+L / Cmd+L manual lock shortcut.
 */
export function useIdleLock({ enabled, onIdleLock }: UseIdleLockOptions): void {
  useEffect(() => {
    if (!enabled) return

    let timerId: number | undefined

    const resetTimer = (): void => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId)
      }
      const timeoutMs = getAutoLockMinutes() * 60 * 1000
      timerId = window.setTimeout(() => {
        onIdleLock()
      }, timeoutMs)
    }

    const handleKeyDown = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault()
        onIdleLock()
        return
      }
      resetTimer()
    }

    resetTimer()

    for (const eventName of ACTIVITY_EVENTS) {
      if (eventName === 'keydown') {
        window.addEventListener('keydown', handleKeyDown)
      } else {
        window.addEventListener(eventName, resetTimer, { passive: true })
      }
    }

    return () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId)
      }
      for (const eventName of ACTIVITY_EVENTS) {
        if (eventName === 'keydown') {
          window.removeEventListener('keydown', handleKeyDown)
        } else {
          window.removeEventListener(eventName, resetTimer)
        }
      }
    }
  }, [enabled, onIdleLock])
}
