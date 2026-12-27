import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ChevronRight, Lock, LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import traceToothIcon from '../assets/trace-tooth.svg'
import {
  OVERVIEW_NAV_ITEM,
  findGroupForPath,
  isNavRouteActive,
  resolveNavGroups,
  type NavBadgeKey,
  type NavGroupId,
  type ResolvedNavGroup
} from '../lib/navigation'
import type { DevPersona } from '../types/clinic'
import { AvatarBadge } from './AvatarBadge'
import { Tooltip } from './Tooltip'

const OPEN_GROUP_STORAGE_KEY = 'oralia_sidebar_open_group_v1'

function readStoredOpenGroup(): NavGroupId | null {
  try {
    const raw = localStorage.getItem(OPEN_GROUP_STORAGE_KEY)
    if (
      raw === 'quotidien' ||
      raw === 'clinique' ||
      raw === 'cabinet' ||
      raw === 'finance' ||
      raw === 'systeme'
    ) {
      return raw
    }
    if (raw === 'none') return null
  } catch {
    // ignore storage errors
  }
  return 'quotidien'
}

function persistOpenGroup(groupId: NavGroupId | null): void {
  try {
    localStorage.setItem(OPEN_GROUP_STORAGE_KEY, groupId ?? 'none')
  } catch {
    // ignore storage errors
  }
}

export interface SidebarProps {
  persona: DevPersona
  badges: Record<NavBadgeKey, number>
  collapsed: boolean
  onToggleCollapse: (next: boolean) => void
  onLock: () => void
  onLogout: () => void
}

interface PopoverState {
  groupId: NavGroupId
  forPath: string
  top: number
  left: number
}

interface OpenGroupAnchor {
  anchorPath: string
  selectedGroup: NavGroupId | null
}

/**
 * Calm accordion navigation sidebar modeled on ProActiveScore structure with Oralia tokens.
 */
export function Sidebar({
  persona,
  badges,
  collapsed,
  onToggleCollapse,
  onLock,
  onLogout
}: SidebarProps): React.JSX.Element {
  const location = useLocation()
  const navigate = useNavigate()

  const navRef = useRef<HTMLElement | null>(null)
  const popoverCloseTimer = useRef<number | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)

  const navGroups = useMemo(() => resolveNavGroups(persona.role, badges), [persona.role, badges])

  const routeGroupId = useMemo(
    () => findGroupForPath(location.pathname, navGroups),
    [location.pathname, navGroups]
  )

  const [openAnchor, setOpenAnchor] = useState<OpenGroupAnchor>(() => ({
    anchorPath: location.pathname,
    selectedGroup: findGroupForPath(location.pathname, navGroups) ?? readStoredOpenGroup()
  }))

  const openGroupId: NavGroupId | null = useMemo(() => {
    const candidate =
      openAnchor.anchorPath === location.pathname
        ? openAnchor.selectedGroup
        : (routeGroupId ?? openAnchor.selectedGroup)

    if (candidate === null) {
      return openAnchor.anchorPath === location.pathname ? null : (navGroups[0]?.id ?? null)
    }
    if (navGroups.some((g) => g.id === candidate)) {
      return candidate
    }
    return routeGroupId ?? navGroups[0]?.id ?? null
  }, [location.pathname, navGroups, openAnchor, routeGroupId])

  const [popoverState, setPopoverState] = useState<PopoverState | null>(null)

  const activePopover = useMemo(() => {
    if (!collapsed || !popoverState || popoverState.forPath !== location.pathname) {
      return null
    }
    const group = navGroups.find((g) => g.id === popoverState.groupId)
    if (!group) return null
    return {
      group,
      top: popoverState.top,
      left: popoverState.left
    }
  }, [collapsed, location.pathname, navGroups, popoverState])

  // Sync resolved open group to localStorage (external store only)
  useEffect(() => {
    persistOpenGroup(openGroupId)
  }, [openGroupId])

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!activePopover) return
    const handlePointerDown = (e: MouseEvent): void => {
      const target = e.target as Node | null
      if (popoverRef.current?.contains(target)) return
      if (navRef.current?.contains(target)) return
      setPopoverState(null)
    }
    const handleKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setPopoverState(null)
      }
    }
    window.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKey)
    }
  }, [activePopover])

  const cancelPopoverClose = (): void => {
    if (popoverCloseTimer.current !== null) {
      window.clearTimeout(popoverCloseTimer.current)
      popoverCloseTimer.current = null
    }
  }

  const schedulePopoverClose = (): void => {
    cancelPopoverClose()
    popoverCloseTimer.current = window.setTimeout(() => {
      setPopoverState(null)
    }, 120)
  }

  const openGroupPopover = (group: ResolvedNavGroup, targetEl: HTMLElement): void => {
    cancelPopoverClose()
    const rect = targetEl.getBoundingClientRect()
    const maxTop = Math.max(12, window.innerHeight - (group.items.length * 44 + 80))
    setPopoverState({
      groupId: group.id,
      forPath: location.pathname,
      top: Math.min(rect.top, maxTop),
      left: rect.right + 10
    })
  }

  const handleToggleGroup = (group: ResolvedNavGroup, triggerEl: HTMLElement): void => {
    if (collapsed) {
      if (activePopover?.group.id === group.id) {
        setPopoverState(null)
      } else {
        openGroupPopover(group, triggerEl)
      }
      return
    }
    const nextGroup = openGroupId === group.id ? null : group.id
    setOpenAnchor({
      anchorPath: location.pathname,
      selectedGroup: nextGroup
    })
  }

  const handleNavKeyDown = (e: ReactKeyboardEvent<HTMLElement>): void => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    const navEl = navRef.current
    if (!navEl) return

    const rows = Array.from(navEl.querySelectorAll<HTMLElement>('[data-sidebar-row="true"]'))
    if (rows.length === 0) return

    const activeEl = document.activeElement as HTMLElement | null
    const currentIndex = activeEl ? rows.indexOf(activeEl) : -1

    e.preventDefault()
    let nextIndex = 0
    if (e.key === 'ArrowDown') {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % rows.length
    } else if (e.key === 'ArrowUp') {
      nextIndex = currentIndex <= 0 ? rows.length - 1 : currentIndex - 1
    } else if (e.key === 'Home') {
      nextIndex = 0
    } else if (e.key === 'End') {
      nextIndex = rows.length - 1
    }
    rows[nextIndex]?.focus()
  }

  const OverviewIcon = OVERVIEW_NAV_ITEM.icon
  const overviewVisible = OVERVIEW_NAV_ITEM.isVisible(persona.role)
  const overviewActive = isNavRouteActive(location.pathname, OVERVIEW_NAV_ITEM.path)

  return (
    <aside
      data-collapsed={collapsed ? 'true' : 'false'}
      className={[
        'sidebar-shell relative flex shrink-0 flex-col justify-between border-r border-border bg-app',
        collapsed ? 'w-[72px] px-2.5 py-3' : 'w-[248px] px-3.5 py-3'
      ].join(' ')}
      aria-label="Barre latérale"
    >
      {/* Top Section: Brand + Navigation */}
      <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto">
        {/* Brand Block */}
        <div
          className={[
            'flex min-h-[48px] shrink-0 items-center',
            collapsed ? 'justify-center' : 'justify-between gap-2 px-1'
          ].join(' ')}
        >
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            title={collapsed ? 'Oralia · Cabinet Dr. Benali' : undefined}
            className={[
              'flex min-w-0 cursor-pointer items-center rounded-[12px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep',
              collapsed ? 'gap-0' : 'gap-2.5'
            ].join(' ')}
          >
            <div className="flex size-[36px] shrink-0 items-center justify-center rounded-[12px] bg-mint">
              <img src={traceToothIcon} alt="" width={22} height={22} className="size-[22px]" />
            </div>
            <div className="sidebar-label" aria-hidden={collapsed}>
              <div className="text-[20px] font-bold leading-[24px] tracking-[-0.01em] text-ink">
                Oralia
              </div>
              <div className="text-[12px] font-medium leading-[16px] text-muted">
                Cabinet Dr. Benali
              </div>
            </div>
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={() => {
                setPopoverState(null)
                onToggleCollapse(true)
              }}
              title="Réduire la barre latérale"
              aria-label="Réduire la barre latérale"
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-card hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep"
            >
              <PanelLeftClose className="size-[18px]" />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={() => {
              setPopoverState(null)
              onToggleCollapse(false)
            }}
            title="Développer la barre latérale"
            aria-label="Développer la barre latérale"
            className="mx-auto mt-1.5 mb-1 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-card hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep"
          >
            <PanelLeftOpen className="size-[18px]" />
          </button>
        )}

        {/* Navigation */}
        <nav
          ref={navRef}
          onKeyDown={handleNavKeyDown}
          aria-label="Navigation principale"
          className="mt-3 flex flex-col gap-1"
        >
          {/* Standalone Vue d'ensemble */}
          {overviewVisible && (
            <button
              type="button"
              data-sidebar-row="true"
              onClick={() => navigate(OVERVIEW_NAV_ITEM.path)}
              aria-current={overviewActive ? 'page' : undefined}
              title={collapsed ? OVERVIEW_NAV_ITEM.label : undefined}
              className={[
                'sidebar-row-pill mb-1.5 flex h-[40px] w-full shrink-0 cursor-pointer items-center rounded-[12px] border text-[15px] leading-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep',
                collapsed ? 'justify-center px-0' : 'gap-2.5 px-3',
                overviewActive
                  ? 'border-border bg-card font-semibold text-deep shadow-soft'
                  : 'border-transparent font-medium text-ink hover:bg-card/70'
              ].join(' ')}
            >
              <OverviewIcon
                className={[
                  'size-[18px] shrink-0',
                  overviewActive ? 'text-deep' : 'text-muted'
                ].join(' ')}
                aria-hidden="true"
              />
              <span className="sidebar-label truncate" aria-hidden={collapsed}>
                {OVERVIEW_NAV_ITEM.label}
              </span>
            </button>
          )}

          {/* Accordion Groups */}
          {navGroups.map((group) => {
            const GroupIcon = group.icon
            const isCurrentGroup = routeGroupId === group.id
            const isOpen = !collapsed && openGroupId === group.id
            const panelId = `sidebar-group-${group.id}`

            return (
              <div key={group.id} className="flex flex-col">
                <button
                  type="button"
                  data-sidebar-row="true"
                  aria-expanded={collapsed ? activePopover?.group.id === group.id : isOpen}
                  aria-controls={!collapsed ? panelId : undefined}
                  aria-haspopup={collapsed ? 'menu' : undefined}
                  onClick={(e) => handleToggleGroup(group, e.currentTarget)}
                  onMouseEnter={(e) => {
                    if (collapsed) openGroupPopover(group, e.currentTarget)
                  }}
                  onMouseLeave={() => {
                    if (collapsed) schedulePopoverClose()
                  }}
                  title={collapsed ? group.label : undefined}
                  className={[
                    'sidebar-row-pill relative flex h-[40px] w-full shrink-0 cursor-pointer items-center rounded-[12px] border text-[15px] leading-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep',
                    collapsed ? 'justify-center px-0' : 'gap-2.5 px-3',
                    isCurrentGroup
                      ? 'border-mint bg-tint font-semibold text-deep'
                      : isOpen
                        ? 'border-border/60 bg-card/60 font-semibold text-ink'
                        : 'border-transparent font-medium text-ink hover:bg-card/70'
                  ].join(' ')}
                >
                  <GroupIcon
                    className={[
                      'size-[18px] shrink-0',
                      isCurrentGroup ? 'text-deep' : 'text-muted'
                    ].join(' ')}
                    aria-hidden="true"
                  />

                  <span
                    className={[
                      'sidebar-label truncate text-left',
                      collapsed ? '' : 'min-w-0 flex-1'
                    ].join(' ')}
                    aria-hidden={collapsed}
                  >
                    {group.label}
                  </span>

                  {!collapsed && (
                    <>
                      {!isOpen && group.totalBadgeCount > 0 && (
                        <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-mint px-2 py-0.5 text-[12px] font-bold leading-[16px] text-deep">
                          {group.totalBadgeCount}
                        </span>
                      )}

                      <ChevronRight
                        data-open={isOpen ? 'true' : 'false'}
                        className={[
                          'sidebar-chevron size-4 shrink-0',
                          isCurrentGroup ? 'text-deep' : 'text-muted'
                        ].join(' ')}
                        aria-hidden="true"
                      />
                    </>
                  )}

                  {collapsed && group.totalBadgeCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 right-2 size-[6px] rounded-full bg-action"
                    />
                  )}
                </button>

                {/* Expanded Children Panel */}
                {!collapsed && (
                  <div
                    id={panelId}
                    data-open={isOpen ? 'true' : 'false'}
                    className="sidebar-accordion-panel"
                  >
                    <div className="sidebar-accordion-inner">
                      <div className="ml-[18px] flex flex-col gap-1 border-l border-mint py-1 pl-3">
                        {group.items.map((item, idx) => {
                          const ItemIcon = item.icon
                          const active = isNavRouteActive(location.pathname, item.path)
                          return (
                            <button
                              key={item.id}
                              type="button"
                              tabIndex={isOpen ? 0 : -1}
                              data-sidebar-row={isOpen ? 'true' : undefined}
                              aria-current={active ? 'page' : undefined}
                              onClick={() => navigate(item.path)}
                              style={{ '--item-idx': Math.min(idx, 5) } as CSSProperties}
                              className={[
                                'sidebar-row-pill sidebar-child-item flex h-[40px] w-full shrink-0 cursor-pointer items-center gap-2.5 rounded-[12px] border px-3 text-[15px] leading-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep',
                                active
                                  ? 'border-border bg-card font-semibold text-deep shadow-soft'
                                  : 'border-transparent font-medium text-muted hover:bg-card/75 hover:text-ink'
                              ].join(' ')}
                            >
                              <ItemIcon
                                className={[
                                  'size-[18px] shrink-0',
                                  active ? 'text-deep' : 'text-muted'
                                ].join(' ')}
                                aria-hidden="true"
                              />
                              <span className="min-w-0 flex-1 truncate text-left whitespace-nowrap">
                                {item.label}
                              </span>
                              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                                <span className="inline-flex shrink-0 items-center rounded-full bg-tint px-2 py-0.5 text-[12px] font-bold leading-[16px] text-deep">
                                  {item.badgeCount}
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </nav>
      </div>

      {/* Hairline + Compact User Card Footer */}
      <div className="mt-2 shrink-0 border-t border-border pt-2.5">
        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5">
            <Tooltip
              side="right"
              content={`${persona.fullName} · ${persona.roleLabel} · ${persona.pcStation}`}
            >
              <div className="flex size-9 items-center justify-center rounded-full">
                <AvatarBadge initials={persona.initials} tone="teal" size="md" />
              </div>
            </Tooltip>
            <Tooltip side="right" content="Verrouiller (Ctrl+L)">
              <button
                type="button"
                onClick={onLock}
                aria-label="Verrouiller (Ctrl+L)"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-card hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep"
              >
                <Lock className="size-4" />
              </button>
            </Tooltip>
            <Tooltip side="right" content="Déconnexion">
              <button
                type="button"
                onClick={onLogout}
                aria-label="Déconnexion"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-card hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep"
              >
                <LogOut className="size-4" />
              </button>
            </Tooltip>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-[12px] px-1 py-1">
            <AvatarBadge initials={persona.initials} tone="teal" size="md" />
            <div className="sidebar-label min-w-0 flex-1 whitespace-nowrap">
              <div className="truncate text-[13px] font-bold leading-[18px] text-ink">
                {persona.fullName}
              </div>
              <div className="truncate text-[12px] font-normal leading-[16px] text-muted">
                {persona.roleLabel} · {persona.pcStation}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <Tooltip content="Verrouiller (Ctrl+L)">
                <button
                  type="button"
                  onClick={onLock}
                  aria-label="Verrouiller (Ctrl+L)"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-card hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep"
                >
                  <Lock className="size-4" />
                </button>
              </Tooltip>
              <Tooltip content="Déconnexion">
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Déconnexion"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-card hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep"
                >
                  <LogOut className="size-4" />
                </button>
              </Tooltip>
            </div>
          </div>
        )}
      </div>

      {/* Collapsed Group Floating Popover */}
      {activePopover && (
        <div
          ref={popoverRef}
          role="menu"
          aria-label={activePopover.group.label}
          onMouseEnter={cancelPopoverClose}
          onMouseLeave={schedulePopoverClose}
          style={{ top: activePopover.top, left: activePopover.left }}
          className="sidebar-popover fixed z-50 w-[236px] rounded-[16px] border border-border bg-card p-2 shadow-card"
        >
          <div className="px-2.5 py-1.5 text-[13px] font-bold leading-[18px] text-deep">
            {activePopover.group.label}
          </div>
          <div className="mt-1 flex flex-col gap-1">
            {activePopover.group.items.map((item) => {
              const ItemIcon = item.icon
              const active = isNavRouteActive(location.pathname, item.path)
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    setPopoverState(null)
                    navigate(item.path)
                  }}
                  className={[
                    'sidebar-row-pill flex h-[40px] w-full cursor-pointer items-center gap-2.5 rounded-[12px] border px-3 text-[15px] leading-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep',
                    active
                      ? 'border-border bg-tint font-semibold text-deep'
                      : 'border-transparent font-medium text-ink hover:bg-app'
                  ].join(' ')}
                >
                  <ItemIcon
                    className={['size-[18px] shrink-0', active ? 'text-deep' : 'text-muted'].join(
                      ' '
                    )}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate text-left whitespace-nowrap">
                    {item.label}
                  </span>
                  {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                    <span className="inline-flex shrink-0 items-center rounded-full bg-mint px-2 py-0.5 text-[12px] font-bold leading-[16px] text-deep">
                      {item.badgeCount}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </aside>
  )
}
