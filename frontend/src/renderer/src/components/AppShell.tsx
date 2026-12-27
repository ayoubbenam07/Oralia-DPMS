import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, HelpCircle, Plus, Search } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useClinicStore } from '../hooks/useClinicStore'
import { useIdleLock } from '../hooks/useIdleLock'
import { can, isAssistantReadOnly } from '../lib/permissions'
import { AvatarBadge } from './AvatarBadge'
import { OfflineBanner } from './ContentStates'
import { Sidebar } from './Sidebar'
import { StatusBar, type StatusBarState } from './StatusBar'
import { Toast } from './Toast'

export function AppShell({ children }: { children: ReactNode }): React.JSX.Element {
  const { persona, isLocked, logout, lockSession } = useAuth()
  const {
    queue,
    isOffline,
    statusBarIssue,
    notifications,
    isSearchOpen,
    isNotificationsOpen,
    isShortcutsOpen,
    openSearch,
    openNotifications,
    openShortcuts,
    closeShortcuts,
    openDrawer,
    openSystemIncident,
    toastPayload,
    clearToast,
    setOffline
  } = useClinicStore()
  const navigate = useNavigate()

  const handleIdleLock = useCallback(() => {
    lockSession()
    navigate('/lock', { replace: true })
  }, [lockSession, navigate])

  useIdleLock({ enabled: !isLocked, onIdleLock: handleIdleLock })

  const [collapsed, setCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 1280 : false
  )

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(max-width: 1280px)')
    const handleChange = (e: MediaQueryListEvent): void => {
      setCollapsed(e.matches)
    }
    mq.addEventListener('change', handleChange)
    return () => mq.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false
      const tag = target.tagName
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
    }

    const handleKeyDown = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        openSearch()
        return
      }

      if (e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) {
        return
      }

      if (e.key === '?') {
        e.preventDefault()
        if (isShortcutsOpen) {
          closeShortcuts()
        } else {
          openShortcuts()
        }
        return
      }

      if (isSearchOpen || isNotificationsOpen || isShortcutsOpen) {
        return
      }

      const key = e.key.toLowerCase()
      const readOnlyAssistant = persona.role === 'ASSISTANT' && isAssistantReadOnly()

      if (key === 'f') {
        e.preventDefault()
        openSearch()
      } else if (key === 'n' && can(persona.role, 'patients_identity') && !readOnlyAssistant) {
        e.preventDefault()
        openDrawer('new-patient')
      } else if (key === 'a' && can(persona.role, 'queue') && !readOnlyAssistant) {
        e.preventDefault()
        openDrawer('arrival')
      } else if (key === 'u' && can(persona.role, 'queue') && !readOnlyAssistant) {
        e.preventDefault()
        openDrawer('emergency')
      } else if (key === 'p' && can(persona.role, 'payments_one')) {
        e.preventDefault()
        navigate('/payments')
      } else if (key === 't') {
        e.preventDefault()
        navigate('/tasks')
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    closeShortcuts,
    isNotificationsOpen,
    isSearchOpen,
    isShortcutsOpen,
    navigate,
    openDrawer,
    openSearch,
    openShortcuts,
    persona.role
  ])

  useEffect(() => {
    if (!toastPayload) return
    const timer = window.setTimeout(() => clearToast(), 5000)
    return () => window.clearTimeout(timer)
  }, [toastPayload, clearToast])

  const statusBarState: StatusBarState = isOffline
    ? 'offline'
    : statusBarIssue === 'save-error'
      ? 'save-error'
      : statusBarIssue === 'backup-late'
        ? 'backup-late'
        : 'normal'

  const canCreateNew = persona.role !== 'ASSISTANT'
  const unreadNotificationCount = notifications.filter(
    (n) => !n.read && (!n.requiredZone || can(persona.role, n.requiredZone))
  ).length

  const handleNewClick = (): void => {
    if (persona.role === 'RECEPTIONIST') {
      openDrawer('new-appointment')
    } else {
      openDrawer('new-patient')
    }
  }

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-app text-ink">
      <div className="flex min-h-0 flex-1">
        <Sidebar
          persona={persona}
          badges={{ queue: queue.length, relances: 2 }}
          collapsed={collapsed}
          onToggleCollapse={setCollapsed}
          onLock={() => {
            lockSession()
            navigate('/lock')
          }}
          onLogout={() => {
            logout()
            navigate('/login')
          }}
        />

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar · Barre supérieure */}
          <header className="flex h-[64px] shrink-0 items-center justify-between border-b border-border bg-card px-8">
            <button
              type="button"
              onClick={openSearch}
              className="flex h-[40px] w-full max-w-[390px] cursor-pointer items-center gap-2 rounded-[12px] bg-app px-3 text-left transition hover:ring-1 hover:ring-deep/30"
            >
              <Search className="size-[18px] shrink-0 text-muted" />
              <span className="flex-1 truncate text-[13px] font-medium leading-[18px] text-muted">
                Rechercher dans le cabinet…
              </span>
              <kbd className="text-[13px] font-semibold leading-[18px] text-muted">Ctrl K</kbd>
            </button>

            <div className="flex items-center gap-3">
              {canCreateNew && (
                <button
                  type="button"
                  onClick={handleNewClick}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] bg-tint px-3 text-[13px] font-bold leading-[18px] text-deep transition hover:bg-mint"
                >
                  <Plus className="size-[18px]" />
                  <span>Nouveau</span>
                </button>
              )}

              <button
                type="button"
                onClick={openNotifications}
                aria-label="Notifications"
                className="relative inline-flex size-[40px] cursor-pointer items-center justify-center rounded-[12px] text-muted transition hover:bg-app hover:text-ink"
              >
                <Bell className="size-[18px]" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute top-2 right-2 size-[6px] rounded-full bg-action" />
                )}
              </button>

              <button
                type="button"
                onClick={openShortcuts}
                aria-label="Aide et raccourcis"
                title="Raccourcis clavier (?)"
                className="inline-flex size-[40px] cursor-pointer items-center justify-center rounded-[12px] text-muted transition hover:bg-app hover:text-ink"
              >
                <HelpCircle className="size-[18px]" />
              </button>

              <div className="flex items-center gap-2 pl-1">
                <AvatarBadge initials={persona.initials} tone="teal" size="md" />
                <div className="hidden text-left sm:block">
                  <div className="text-[13px] font-bold leading-[18px] text-ink">
                    {persona.fullName}
                  </div>
                  <div className="text-[13px] font-normal leading-[18px] text-muted">
                    {persona.roleLabel}
                  </div>
                </div>
                <ChevronDown className="size-[16px] text-muted" />
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="relative min-h-0 flex-1 overflow-y-auto px-8 py-6">
            {isOffline && (
              <div className="mx-auto mb-5 max-w-[1128px]">
                <OfflineBanner
                  compact
                  actionLabel="Rétablir la synchro"
                  onAction={() => setOffline(false)}
                />
              </div>
            )}
            {children}
          </main>
        </div>
      </div>

      {/* Status Bar · Barre d'état */}
      <StatusBar
        state={statusBarState}
        syncPeer={persona.syncPeer}
        onToggleOffline={() => setOffline(!isOffline)}
        onRetrySave={() => {
          openSystemIncident('save-error')
        }}
        onVerifyBackup={() => {
          openSystemIncident('backup-late')
        }}
      />

      {/* Floating Notification Toast */}
      {toastPayload && (
        <Toast
          floating
          title={toastPayload.title}
          detail={toastPayload.detail}
          variant={toastPayload.variant}
          actionLabel={toastPayload.actionLabel}
          onAction={toastPayload.onAction}
          onClose={clearToast}
        />
      )}
    </div>
  )
}
