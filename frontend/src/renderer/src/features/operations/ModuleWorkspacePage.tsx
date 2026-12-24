import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ShieldAlert } from 'lucide-react'
import { Button } from '../../components/Button'
import { useAuth } from '../../hooks/useAuth'
import type { StaffRole } from '../../types/auth'

interface ModuleWorkspacePageProps {
  title: string
  subtitle: string
  allowedRoles?: StaffRole[]
}

export function ModuleWorkspacePage({
  title,
  subtitle,
  allowedRoles
}: ModuleWorkspacePageProps): React.JSX.Element {
  const { persona } = useAuth()
  const navigate = useNavigate()

  const isRestricted = allowedRoles && !allowedRoles.includes(persona.role)

  if (isRestricted) {
    return (
      <div className="mx-auto flex max-w-[780px] flex-col gap-6 pt-6">
        <section className="flex flex-col items-start gap-4 rounded-[24px] bg-card p-8 shadow-soft">
          <div className="flex size-12 items-center justify-center rounded-[14px] bg-amber text-amber-text">
            <ShieldAlert className="size-6" />
          </div>
          <h1 className="text-[28px] font-bold leading-[36px] text-ink">Accès réservé</h1>
          <p className="text-[15px] leading-[22px] text-muted">
            Le module <strong className="text-ink">{title}</strong> est réservé au Dentiste selon
            les règles de confidentialité du cabinet (R2).
          </p>
          <Button type="button" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="size-4" />
            Retour à la vue d’ensemble
          </Button>
        </section>
      </div>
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

      <section className="rounded-[24px] bg-card p-8 shadow-soft">
        <p className="text-[15px] leading-[22px] text-muted">
          Module prêt pour les travaux de la section correspondante. La navigation de rôle ({' '}
          <strong className="text-ink">{persona.roleLabel}</strong> ) et le contexte cabinet sont
          actifs.
        </p>
      </section>
    </div>
  )
}
