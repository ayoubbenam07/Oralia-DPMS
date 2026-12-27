import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { can, type PermissionZone } from '../lib/permissions'
import type { StaffRole } from '../types/auth'
import { NoPermission } from './ContentStates'

interface ProtectedRouteProps {
  allowedRoles?: StaffRole[]
  requiredZone?: PermissionZone
  deniedTitle?: string
}

export function ProtectedRoute({
  allowedRoles,
  requiredZone,
  deniedTitle = 'Accès réservé à votre rôle'
}: ProtectedRouteProps): React.JSX.Element {
  const { isAuthenticated, user, isLocked, needsRecoveryCheck } = useAuth()
  const location = useLocation()

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />
  }

  if (isLocked) {
    return <Navigate to="/lock" replace />
  }

  if (needsRecoveryCheck && location.pathname !== '/recovery') {
    return <Navigate to="/recovery" replace />
  }

  const roleAllowed = !allowedRoles || allowedRoles.includes(user.role)
  const zoneAllowed = !requiredZone || can(user.role, requiredZone)

  if (!roleAllowed || !zoneAllowed) {
    return <NoPermission title={deniedTitle} />
  }

  return <Outlet />
}
