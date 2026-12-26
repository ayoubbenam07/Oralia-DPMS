import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../../components/Button'
import { NoPermission } from '../../components/ContentStates'
import { EmptyState } from '../../components/EmptyState'
import { useAuth } from '../../hooks/useAuth'
import { can, type PermissionZone } from '../../lib/permissions'
import type { StaffRole } from '../../types/auth'

interface ModuleWorkspacePageProps {
  title: string
  subtitle: string
  allowedRoles?: StaffRole[]
  requiredZone?: PermissionZone
}

export function ModuleWorkspacePage({
  title,
  subtitle,
  allowedRoles,
  requiredZone
}: ModuleWorkspacePageProps): React.JSX.Element {
  const { persona } = useAuth()
  const navigate = useNavigate()

  const roleRestricted = Boolean(allowedRoles && !allowedRoles.includes(persona.role))
  const zoneRestricted = Boolean(requiredZone && !can(persona.role, requiredZone))

  if (roleRestricted || zoneRestricted) {
    return (
      <NoPermission
        description={`Le module ${title} est réservé selon les autorisations du cabinet. Revenez à l’accueil ou demandez au Dentiste de vérifier vos accès.`}
      />
    )
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            {title}
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">{subtitle}</p>
        </div>

        <Button type="button" variant="secondary" onClick={() => navigate('/dashboard')}>
          <ArrowLeft className="size-4" />
          Vue d’ensemble
        </Button>
      </div>

      <EmptyState
        variant="empty"
        title="Module prêt"
        description={`Espace configuré pour le rôle ${persona.roleLabel}. Les écrans correspondants s’afficheront ici dès leur intégration.`}
      />
    </div>
  )
}
