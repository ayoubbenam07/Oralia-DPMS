import { NavLink } from 'react-router-dom'

const SYSTEM_TABS = [
  { to: '/system', label: 'Sauvegarde et restauration', end: true },
  { to: '/system/sync', label: 'Système et synchronisation' },
  { to: '/activity', label: 'Journal d’activité' }
]

export function SystemTabs(): React.JSX.Element {
  return (
    <nav
      aria-label="Navigation système"
      className="flex flex-wrap items-center gap-2 border-b border-border pb-3"
    >
      {SYSTEM_TABS.map((tab) => (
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
