import { NavLink } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import type { StaffRole } from '../../types/auth'

interface ReminderTab {
  to: string
  label: string
  end?: boolean
  allowedRoles: StaffRole[]
}

const REMINDER_TABS: ReminderTab[] = [
  {
    to: '/followups',
    label: 'Patients à relancer',
    end: true,
    allowedRoles: ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST']
  },
  {
    to: '/followups/tomorrow',
    label: 'Rappels de demain',
    allowedRoles: ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST']
  },
  {
    to: '/followups/templates',
    label: 'Modèles',
    allowedRoles: ['DENTIST', 'INFORMATICIENNE']
  },
  {
    to: '/followups/log',
    label: 'Journal',
    allowedRoles: ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST']
  },
  {
    to: '/followups/campaigns',
    label: 'Campagnes',
    allowedRoles: ['DENTIST']
  },
  {
    to: '/followups/satisfaction',
    label: 'Satisfaction',
    allowedRoles: ['DENTIST']
  },
  {
    to: '/followups/birthdays',
    label: 'Anniversaires',
    allowedRoles: ['DENTIST', 'INFORMATICIENNE']
  }
]

export function RemindersTabs(): React.JSX.Element {
  const { user } = useAuth()
  const visibleTabs = user
    ? REMINDER_TABS.filter((tab) => tab.allowedRoles.includes(user.role))
    : []

  return (
    <nav
      aria-label="Navigation des relances"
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
