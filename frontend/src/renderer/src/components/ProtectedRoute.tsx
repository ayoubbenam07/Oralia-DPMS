import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ShieldAlert } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { can, type PermissionZone } from '../lib/permissions'
import type { StaffRole } from '../types/auth'
import { Button } from './Button'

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
  const navigate = useNavigate()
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
    return (
      <div className="mx-auto flex max-w-[780px] flex-col gap-6 pt-6">
        <section className="flex flex-col items-start gap-4 rounded-[24px] bg-card p-8 shadow-soft">
          <div className="flex size-12 items-center justify-center rounded-[12px] bg-app text-muted">
            <ShieldAlert className="size-6" />
          </div>
          <h1 className="text-[24px] font-bold leading-[32px] text-ink">{deniedTitle}</h1>
          <p className="text-[15px] leading-[22px] text-muted">
            Retournez à l’accueil ou contactez le Dentiste pour accéder à cette section.
          </p>
          <Button type="button" onClick={() => navigate('/dashboard', { replace: true })}>
            <ArrowLeft className="size-4" />
            Retour à l’accueil
          </Button>
        </section>
      </div>
    )
  }

  return <Outlet />
}
