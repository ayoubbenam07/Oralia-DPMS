import { useNavigate } from 'react-router-dom'
import { ArrowLeft, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react'
import { Banner } from './Banner'
import { Button } from './Button'
import { EmptyState } from './EmptyState'

export interface ErrorStateProps {
  title?: string
  description?: string
  retryLabel?: string
  onRetry?: () => void
  className?: string
}

/**
 * N2 · Erreur (Figma 5:50215).
 */
export function ErrorState({
  title = 'Impossible de charger cette vue',
  description = 'Le poste distant ne répond pas. Vérifiez la connexion locale, puis réessayez.',
  retryLabel = 'Réessayer',
  onRetry,
  className = ''
}: ErrorStateProps): React.JSX.Element {
  return (
    <EmptyState
      variant="error"
      title={title}
      description={description}
      className={className}
      action={
        onRetry ? (
          <Button type="button" onClick={onRetry}>
            <RefreshCw className="size-4" />
            {retryLabel}
          </Button>
        ) : undefined
      }
    />
  )
}

export interface OfflineBannerProps {
  title?: string
  description?: string
  compact?: boolean
  onAction?: () => void
  actionLabel?: string
  className?: string
}

/**
 * N2 · Hors ligne (Figma 5:50414), available as inline banner or full card.
 */
export function OfflineBanner({
  title = 'Le poste distant est hors ligne',
  description = 'Les données locales restent accessibles. Les changements seront synchronisés au retour du réseau.',
  compact = false,
  onAction,
  actionLabel = 'Continuer en local',
  className = ''
}: OfflineBannerProps): React.JSX.Element {
  if (compact) {
    return (
      <Banner
        variant="warning"
        title={title}
        detail={description}
        icon={<WifiOff className="size-5 shrink-0" />}
        action={
          onAction ? (
            <Button type="button" size="sm" variant="secondary" onClick={onAction}>
              {actionLabel}
            </Button>
          ) : undefined
        }
        className={className}
      />
    )
  }

  return (
    <EmptyState
      variant="empty"
      title={title}
      description={description}
      icon={<WifiOff className="size-5 text-amber-text" />}
      className={className}
      action={
        onAction ? (
          <Button type="button" variant="secondary" onClick={onAction}>
            {actionLabel}
          </Button>
        ) : undefined
      }
    />
  )
}

export interface NoPermissionProps {
  title?: string
  description?: string
  onBack?: () => void
  className?: string
}

/**
 * N2 · Accès réservé à votre rôle (Figma 5:50613).
 */
export function NoPermission({
  title = 'Accès réservé à votre rôle',
  description = 'Revenez à l’accueil ou demandez au Dentiste de vérifier vos autorisations.',
  onBack,
  className = ''
}: NoPermissionProps): React.JSX.Element {
  const navigate = useNavigate()

  return (
    <div className={['mx-auto flex max-w-[790px] flex-col gap-6 pt-6', className].join(' ')}>
      <EmptyState
        variant="forbidden"
        title={title}
        description={description}
        icon={<ShieldAlert className="size-5" />}
        action={
          <Button
            type="button"
            onClick={() => {
              if (onBack) {
                onBack()
              } else {
                navigate('/dashboard', { replace: true })
              }
            }}
          >
            <ArrowLeft className="size-4" />
            Retour à l’accueil
          </Button>
        }
      />
    </div>
  )
}

export interface NotFoundProps {
  title?: string
  description?: string
  className?: string
}

/**
 * N2 · Introuvable / 404 (Figma 5:50756).
 */
export function NotFound({
  title = 'Cette page n’existe plus',
  description = 'Elle a peut-être été déplacée. Revenez à l’accueil pour continuer.',
  className = ''
}: NotFoundProps): React.JSX.Element {
  const navigate = useNavigate()

  return (
    <div className={['mx-auto flex max-w-[790px] flex-col gap-6 pt-6', className].join(' ')}>
      <EmptyState
        variant="empty"
        title={title}
        description={description}
        action={
          <Button type="button" onClick={() => navigate('/dashboard', { replace: true })}>
            <ArrowLeft className="size-4" />
            Retour à l’accueil
          </Button>
        }
      />
    </div>
  )
}
