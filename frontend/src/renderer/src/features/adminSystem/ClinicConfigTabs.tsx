import { NavLink } from 'react-router-dom'

const CONFIG_TABS = [
  { to: '/settings/clinic', label: 'Paramètres du cabinet' },
  { to: '/settings/catalog', label: 'Catalogue de soins' },
  { to: '/settings/documents', label: 'Modèles de documents' },
  { to: '/settings/consents', label: 'Lien Oralia & consentements' },
  { to: '/settings/import-export', label: 'Import et export' }
]

export function ClinicConfigTabs(): React.JSX.Element {
  return (
    <nav
      aria-label="Navigation configuration cabinet"
      className="flex flex-wrap items-center gap-2 border-b border-border pb-3"
    >
      {CONFIG_TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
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
