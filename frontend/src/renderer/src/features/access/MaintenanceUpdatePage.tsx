import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { Banner } from '../../components/Banner'
import { Button } from '../../components/Button'
import { ProgressBar } from '../../components/ProgressBar'
import { useAuth } from '../../hooks/useAuth'
import { can } from '../../lib/permissions'
import { AuthLayout } from './AuthLayout'

/**
 * A8 · Mise à jour du cabinet (Figma 3:14556).
 */
export function MaintenanceUpdatePage(): React.JSX.Element {
  const { persona } = useAuth()
  const navigate = useNavigate()
  const isDentist = can(persona.role, 'settings')

  const [installing, setInstalling] = useState(false)
  const [progress, setProgress] = useState(0)
  const [completed, setCompleted] = useState(false)

  const handleInstall = (): void => {
    if (!isDentist || installing) return
    setInstalling(true)
    setProgress(25)
    window.setTimeout(() => setProgress(70), 400)
    window.setTimeout(() => {
      setProgress(100)
      setInstalling(false)
      setCompleted(true)
    }, 900)
  }

  return (
    <AuthLayout>
      <RefreshCw className="size-5 text-deep" aria-hidden="true" />
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] font-bold leading-[40px] text-ink">Mise à jour du cabinet</h1>
        <p className="text-[15px] font-medium leading-[22px] text-muted">
          {completed
            ? 'Version installée 1.4.1 · Poste prêt pour la reprise.'
            : 'Version installée 1.4.0 · Mise à jour 1.4.1 disponible.'}
        </p>
      </div>

      {completed ? (
        <Banner
          variant="info"
          title="Mise à jour installée ✓"
          detail="La base locale du cabinet est à jour."
        />
      ) : (
        <Banner
          variant="warning"
          title="Redémarrage nécessaire"
          detail="Les deux postes doivent fermer leur session avant de poursuivre."
        />
      )}

      {installing && <ProgressBar label="Installation en cours…" value={progress} showValue />}

      {!isDentist && !completed && (
        <Banner
          variant="info"
          title="Validation Dentiste requise"
          detail="Seul le Dentiste peut lancer l’installation sur les postes du cabinet."
        />
      )}

      <div className="flex flex-col gap-2">
        {completed ? (
          <Button type="button" fullWidth onClick={() => navigate('/dashboard', { replace: true })}>
            Revenir à l’accueil
          </Button>
        ) : (
          <>
            <Button
              type="button"
              fullWidth
              disabled={!isDentist}
              loading={installing}
              loadingLabel="Installation de la mise à jour…"
              onClick={handleInstall}
            >
              Installer la mise à jour
            </Button>
            <Button type="button" variant="ghost" fullWidth onClick={() => navigate('/dashboard')}>
              Plus tard
            </Button>
          </>
        )}
      </div>
    </AuthLayout>
  )
}
