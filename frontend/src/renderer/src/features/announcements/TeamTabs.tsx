import { NavLink } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import type { StaffRole } from '../../types/auth'

interface TabItem {
  to: string
  label: string
  end?: boolean
  allowedRoles: StaffRole[]
}

const TEAM_TABS: TabItem[] = [
  {
    to: '/tasks',
    label: 'Tâches et équipe',
    end: true,
    allowedRoles: ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST', 'ASSISTANT']
  },
  {
    to: '/tasks/messages',
    label: 'Messagerie interne',
    allowedRoles: ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST', 'ASSISTANT']
  },
  {
    to: '/tasks/schedule',
    label: 'Planning du personnel',
    allowedRoles: ['DENTIST']
  }
]

export function TeamTabs(): React.JSX.Element {
  const { user } = useAuth()
  const visibleTabs = user ? TEAM_TABS.filter((tab) => tab.allowedRoles.includes(user.role)) : []

  return (
    <nav
      aria-label="Navigation équipe"
      className="flex flex-wrap items-center gap-2 border-b border-border pb-3"
    >
      {visibleTabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            [
              'inline-flex h-[38px] items-center rounded-[12px] px-3.5 text-[14px] font-semibold transition-colors',
              isActive ? 'bg-tint text-deep' : 'text-muted hover:bg-card hover:text-ink'
            ].join(' ')
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
