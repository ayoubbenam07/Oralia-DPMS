import { useNavigate } from 'react-router-dom'
import { AlertTriangle, HardDrive } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { can } from '../../lib/permissions'

export type SystemIncidentKind = 'save-error' | 'backup-late' | null

interface SystemIncidentModalProps {
  incident: SystemIncidentKind
  onClose: () => void
  onRetrySave: () => void
}

/**
 * N2 · Système incident dialogs matching Figma 11 Prototype (5:25342 & 5:25683).
 */
export function SystemIncidentModal({
  incident,
  onClose,
  onRetrySave
}: SystemIncidentModalProps): React.JSX.Element | null {
  const { persona } = useAuth()
  const { showToast } = useClinicStore()
  const navigate = useNavigate()

  if (!incident) return null

  const isSaveError = incident === 'save-error'

  return (
    <ModalDialog open={Boolean(incident)} onClose={onClose} maxWidthClass="max-w-[560px]">
      <div className="flex flex-col gap-4 p-7">
        <div
          className={[
            'flex size-11 items-center justify-center rounded-[12px]',
            isSaveError ? 'bg-rose text-red-text' : 'bg-amber text-amber-text'
          ].join(' ')}
        >
          {isSaveError ? <AlertTriangle className="size-5" /> : <HardDrive className="size-5" />}
        </div>

        <div className="flex flex-col gap-1.5">
          <h2 className="text-[24px] font-bold leading-[32px] text-ink">
            {isSaveError ? 'Échec d’enregistrement' : 'Sauvegarde en retard'}
          </h2>
          <p className="text-[15px] leading-[22px] text-muted">
            {isSaveError
              ? 'La note de séance est conservée sur ce poste.'
              : 'La sauvegarde automatique n’a pas abouti.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Fermer
          </Button>
          {isSaveError ? (
            <Button
              type="button"
              onClick={() => {
                onRetrySave()
                onClose()
              }}
            >
              Réessayer
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => {
                onClose()
                if (can(persona.role, 'backup')) {
                  navigate('/system')
                } else {
                  showToast({
                    title: 'Vérification demandée',
                    detail: 'Le Dentiste peut vérifier la sauvegarde depuis Sauvegarde & système.',
                    variant: 'info'
                  })
                }
              }}
            >
              Vérifier la sauvegarde
            </Button>
          )}
        </div>
      </div>
    </ModalDialog>
  )
}
