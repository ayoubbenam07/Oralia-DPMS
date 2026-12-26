export type StatusBarState = 'normal' | 'offline' | 'save-error' | 'backup-late'

export interface StatusBarProps {
  state: StatusBarState
  syncPeer: string
  lastSavedAt?: string
  backupLabel?: string
  version?: string
  onToggleOffline?: () => void
  onRetrySave?: () => void
  onVerifyBackup?: () => void
  className?: string
}

/**
 * 4-state bottom status bar mapped to Figma `Barre d’état` (3:1711).
 */
export function StatusBar({
  state,
  syncPeer,
  lastSavedAt = '10:42',
  backupLabel = 'Sauvegarde aujourd’hui 07:00',
  version = 'Oralia 1.4.0',
  onToggleOffline,
  onRetrySave,
  onVerifyBackup,
  className = ''
}: StatusBarProps): React.JSX.Element {
  const dotClass =
    state === 'save-error'
      ? 'bg-danger'
      : state === 'offline' || state === 'backup-late'
        ? 'bg-warning'
        : 'bg-teal'

  const peerLabel = state === 'offline' ? `${syncPeer} hors ligne` : `Synchronisé avec ${syncPeer}`
  const linkLabel = state === 'offline' ? 'Lien Oralia : inactif' : 'Lien Oralia : actif'

  return (
    <footer
      className={[
        'flex h-[32px] shrink-0 items-center gap-3.5 border-t border-border bg-card px-6 text-[13px] leading-[18px] text-muted',
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type="button"
        onClick={onToggleOffline}
        title="Basculer l'état de connexion Oralia"
        className="inline-flex cursor-pointer items-center gap-2 font-medium hover:text-ink"
      >
        <span className={['size-[7px] shrink-0 rounded-full', dotClass].join(' ')} />
        <span>{peerLabel}</span>
      </button>

      <span aria-hidden="true">·</span>

      {state === 'save-error' ? (
        <button
          type="button"
          onClick={onRetrySave}
          className="cursor-pointer font-medium text-red-text hover:underline"
        >
          Échec d’enregistrement · Réessayer
        </button>
      ) : (
        <span className="font-medium">
          {state === 'offline'
            ? `Enregistré localement ${lastSavedAt}`
            : `Enregistré ${lastSavedAt}`}
        </span>
      )}

      <span aria-hidden="true">·</span>

      {state === 'backup-late' ? (
        <button
          type="button"
          onClick={onVerifyBackup}
          className="hidden cursor-pointer font-medium text-amber-text hover:underline sm:inline"
        >
          Sauvegarde en retard · Vérifier
        </button>
      ) : (
        <span className="hidden font-medium sm:inline">{backupLabel}</span>
      )}

      <span className="hidden sm:inline" aria-hidden="true">
        ·
      </span>

      <span className="font-medium">{linkLabel}</span>

      <span className="ml-auto font-semibold">{version}</span>
    </footer>
  )
}
