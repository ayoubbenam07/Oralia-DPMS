import { useLocation, useNavigate } from 'react-router-dom'
import { Tabs, type TabItem } from '../../components/Tabs'

const ADMIN_TABS: TabItem[] = [
  { id: '/settings/users', label: 'Utilisateurs' },
  { id: '/settings/permissions', label: 'Droits et permissions' },
  { id: '/settings/appearance', label: 'Apparence' },
  { id: '/settings/security', label: 'Sécurité' },
  { id: '/help', label: 'Aide et raccourcis' }
]

/**
 * Navigation tabs shared across M4, M5, M11, and M12 Administration screens.
 */
export function AdminSubnav(): React.JSX.Element {
  const location = useLocation()
  const navigate = useNavigate()

  const activeId =
    ADMIN_TABS.find((tab) => location.pathname.startsWith(tab.id))?.id ?? '/settings/users'

  return (
    <Tabs
      ariaLabel="Sections d’administration"
      items={ADMIN_TABS}
      activeId={activeId}
      onChange={(nextPath) => navigate(nextPath)}
    />
  )
}
