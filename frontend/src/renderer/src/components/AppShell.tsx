import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  Box,
  Calendar,
  CheckSquare,
  ChevronDown,
  Eye,
  FileText,
  FlaskConical,
  HelpCircle,
  LayoutGrid,
  ListOrdered,
  Lock,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Pill,
  Plus,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Users,
  Wallet
} from 'lucide-react'
import traceToothIcon from '../assets/trace-tooth.svg'
import { useAuth } from '../hooks/useAuth'
import { useClinicStore } from '../hooks/useClinicStore'
import { useIdleLock } from '../hooks/useIdleLock'
import { can, isAssistantReadOnly } from '../lib/permissions'
import type { StaffRole } from '../types/auth'
import { AvatarBadge } from './AvatarBadge'
import { OfflineBanner } from './ContentStates'
import { StatusBar, type StatusBarState } from './StatusBar'
import { Toast } from './Toast'

interface NavItemDef {
  id: string
  label: string
  path: string
  icon: ReactNode
  badgeCount?: number
  isVisible: (role: StaffRole) => boolean
}

interface NavGroupDef {
  id: string
  title: string
  items: NavItemDef[]
}

function buildNavGroups(role: StaffRole, queueCount: number): NavGroupDef[] {
  const groups: NavGroupDef[] = [
    {
      id: 'quotidien',
      title: 'QUOTIDIEN',
      items: [
        {
          id: 'overview',
          label: 'Vue d’ensemble',
          path: '/dashboard',
          icon: <LayoutGrid className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'overview')
        },
        {
          id: 'queue',
          label: 'File d’attente',
          path: '/queue',
          icon: <ListOrdered className="size-[18px] shrink-0" />,
          badgeCount: queueCount,
          isVisible: (r) => can(r, 'queue')
        },
        {
          id: 'agenda',
          label: 'Agenda & RDV',
          path: '/agenda',
          icon: <Calendar className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'agenda')
        },
        {
          id: 'patients',
          label: 'Patients',
          path: '/patients',
          icon: <Users className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'patients_identity')
        },
        {
          id: 'followups',
          label: 'Relances',
          path: '/followups',
          icon: <Phone className="size-[18px] shrink-0" />,
          badgeCount: 2,
          isVisible: (r) => can(r, 'relances')
        }
      ]
    },
    {
      id: 'clinique',
      title: 'CLINIQUE',
      items: [
        {
          id: 'plans',
          label: 'Plans & devis',
          path: '/plans',
          icon: <FileText className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'plans_prices')
        },
        {
          id: 'imaging',
          label: 'Imagerie',
          path: '/imaging',
          icon: <Eye className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'patients_clinical')
        },
        {
          id: 'prescriptions',
          label: 'Ordonnances',
          path: '/prescriptions',
          icon: <Pill className="size-[18px] shrink-0" />,
          isVisible: (r) =>
            can(r, 'patients_clinical') && !(r === 'ASSISTANT' && isAssistantReadOnly())
        },
        {
          id: 'lab',
          label: 'Laboratoire',
          path: '/lab',
          icon: <FlaskConical className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'lab')
        },
        {
          id: 'sterilization',
          label: 'Stérilisation',
          path: '/sterilization',
          icon: <ShieldCheck className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'sterilisation')
        }
      ]
    },
    {
      id: 'cabinet',
      title: 'CABINET',
      items: [
        {
          id: 'stock',
          label: 'Stock & fournisseurs',
          path: '/stock',
          icon: <Box className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'stock')
        },
        {
          id: 'tasks',
          label: 'Tâches & équipe',
          path: '/tasks',
          icon: <CheckSquare className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'overview')
        },
        {
          id: 'announcements',
          label: 'Annonces & congés',
          path: '/announcements',
          icon: <Bell className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'announcements_read') || can(r, 'announcements_publish')
        }
      ]
    },
    {
      id: 'finance',
      title: role === 'RECEPTIONIST' ? 'ENCAISSEMENT' : 'FINANCE & ANALYSES',
      items: [
        {
          id: 'payments',
          label: 'Paiements',
          path: '/payments',
          icon: <Wallet className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'payments_one') || can(r, 'payments_totals')
        },
        {
          id: 'cashflow',
          label: 'Caisse & dépenses',
          path: '/cashflow',
          icon: <Wallet className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'payments_totals')
        },
        {
          id: 'reports',
          label: 'Rapports & analyses',
          path: '/reports',
          icon: <BarChart3 className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'reports')
        }
      ]
    },
    {
      id: 'systeme',
      title: 'SYSTÈME',
      items: [
        {
          id: 'system',
          label: 'Sauvegarde & système',
          path: '/system',
          icon: <Settings className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'backup')
        },
        {
          id: 'activity',
          label: 'Journal d’activité',
          path: '/activity',
          icon: <ScrollText className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'journal')
        },
        {
          id: 'settings',
          label: 'Paramètres',
          path: '/settings',
          icon: <Settings className="size-[18px] shrink-0" />,
          isVisible: (r) => can(r, 'settings')
        }
      ]
    }
  ]

  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.isVisible(role))
    }))
    .filter((group) => group.items.length > 0)
}

function isRouteActive(pathname: string, itemPath: string): boolean {
  if (itemPath === '/dashboard') {
    return (
      pathname === '/dashboard' ||
      pathname === '/b1' ||
      pathname === '/b2' ||
      pathname === '/b3' ||
      pathname === '/b4'
    )
  }
  if (itemPath === '/queue') {
    return (
      pathname.startsWith('/queue') ||
      pathname === '/b5' ||
      pathname === '/chairside' ||
      pathname === '/fast-visit'
    )
  }
  if (itemPath === '/stock') {
    return pathname.startsWith('/stock')
  }
  if (itemPath === '/followups') {
    return pathname.startsWith('/followups')
  }
  return pathname.startsWith(itemPath)
}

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
  const location = useLocation()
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

  const navGroups = buildNavGroups(persona.role, queue.length)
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
        {/* Sidebar · Navigation latérale */}
        <aside
          className={[
            'flex shrink-0 flex-col justify-between border-r border-border bg-card transition-[width] duration-200',
            collapsed ? 'w-[72px] px-2.5 py-3' : 'w-[248px] px-[15px] py-3'
          ].join(' ')}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-0.5">
            {/* Brand Header */}
            <div
              className={[
                'flex min-h-[48px] shrink-0 items-center',
                collapsed ? 'justify-center' : 'justify-between gap-2'
              ].join(' ')}
            >
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="flex min-w-0 cursor-pointer items-center gap-2 text-left"
              >
                <div className="flex size-[36px] shrink-0 items-center justify-center rounded-[12px] bg-mint">
                  <img src={traceToothIcon} alt="" width={22} height={22} className="size-[22px]" />
                </div>
                {!collapsed && (
                  <div className="min-w-0">
                    <div className="truncate text-[22px] font-bold leading-[28px] text-ink">
                      Oralia
                    </div>
                    <div className="truncate text-[12px] font-normal leading-[16px] text-muted">
                      Cabinet Dr. Benali · Bouira
                    </div>
                  </div>
                )}
              </button>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => setCollapsed(true)}
                  title="Réduire la barre latérale"
                  aria-label="Réduire la barre latérale"
                  className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-muted transition hover:bg-app hover:text-ink"
                >
                  <PanelLeftClose className="size-[18px]" />
                </button>
              )}
            </div>

            {collapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                title="Développer la barre latérale"
                aria-label="Développer la barre latérale"
                className="mx-auto my-1 inline-flex size-9 cursor-pointer items-center justify-center rounded-[10px] text-muted transition hover:bg-app hover:text-ink"
              >
                <PanelLeftOpen className="size-[18px]" />
              </button>
            )}

            {/* Navigation Groups */}
            <nav className="mt-1 flex flex-col gap-1.5" aria-label="Navigation principale">
              {navGroups.map((group) => (
                <div key={group.id} className="flex flex-col">
                  {!collapsed && (
                    <div className="px-[9px] py-0.5 text-[11px] font-semibold tracking-[0.03em] text-muted uppercase">
                      {group.title}
                    </div>
                  )}
                  {group.items.map((item) => {
                    const active = isRouteActive(location.pathname, item.path)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigate(item.path)}
                        title={collapsed ? item.label : undefined}
                        className={[
                          'flex min-h-[32px] w-full cursor-pointer items-center rounded-[10px] transition-colors',
                          collapsed ? 'justify-center px-0 py-2' : 'gap-2 px-[9px]',
                          active
                            ? 'bg-tint font-semibold text-deep'
                            : 'font-semibold text-muted hover:bg-app hover:text-ink'
                        ].join(' ')}
                      >
                        <span className={active ? 'text-deep' : 'text-muted'}>{item.icon}</span>
                        {!collapsed && (
                          <>
                            <span className="truncate text-[13px] leading-[18px]">
                              {item.label}
                            </span>
                            {typeof item.badgeCount === 'number' && (
                              <span className="ml-auto inline-flex items-center rounded-full bg-tint px-[6px] text-[12px] font-bold leading-[18px] text-deep">
                                {item.badgeCount}
                              </span>
                            )}
                          </>
                        )}
                      </button>
                    )
                  })}
                </div>
              ))}
            </nav>
          </div>

          {/* Local Session Footer */}
          <div className="mt-2 flex shrink-0 flex-col gap-1.5 pt-2">
            {!collapsed && (
              <div className="flex items-center gap-2 rounded-[12px] bg-app px-2 py-1.5">
                <AvatarBadge initials={persona.initials} tone="teal" size="md" />
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-bold leading-[18px] text-ink">
                    {persona.fullName}
                  </div>
                  <div className="truncate text-[12px] font-normal leading-[16px] text-muted">
                    {persona.roleLabel} · {persona.pcStation}
                  </div>
                </div>
              </div>
            )}

            <div
              className={[
                'flex items-center',
                collapsed ? 'flex-col gap-1' : 'gap-3 px-1 pt-0.5'
              ].join(' ')}
            >
              <button
                type="button"
                onClick={() => {
                  lockSession()
                  navigate('/lock')
                }}
                title="Verrouiller"
                className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-1.5 py-1 text-[13px] font-medium leading-[18px] text-muted transition hover:bg-app hover:text-ink"
              >
                <Lock className="size-[16px] shrink-0" />
                {!collapsed && <span>Verrouiller</span>}
              </button>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => {
                    logout()
                    navigate('/login')
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-1.5 py-1 text-[13px] font-medium leading-[18px] text-muted transition hover:bg-app hover:text-ink"
                >
                  <LogOut className="size-[16px] shrink-0" />
                  <span>Déconnexion</span>
                </button>
              )}
            </div>
          </div>
        </aside>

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
