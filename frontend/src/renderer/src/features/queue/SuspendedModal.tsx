import { useNavigate } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'

export function SuspendedModal(): React.JSX.Element {
  const { persona } = useAuth()
  const { activeModal, closeModal } = useClinicStore()
  const navigate = useNavigate()

  const isDentist = persona.role === 'DENTIST'

  return (
    <ModalDialog
      open={activeModal === 'suspended-treatment'}
      onClose={closeModal}
      maxWidthClass="max-w-[538px]"
    >
      <div className="flex flex-col gap-5 p-7">
        <div className="flex items-start gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-rose text-red-text">
            <AlertCircle className="size-5" />
          </div>
          <div>
            <h2 className="text-[24px] font-bold leading-[32px] text-ink">Traitement suspendu</h2>
            <p className="mt-0.5 text-[14px] font-medium text-muted">
              Karim Benali · Dossier P-0024
            </p>
          </div>
        </div>

        <p className="text-[15px] font-semibold leading-[22px] text-red-text">
          Tension non stabilisée. Avis cardiologue requis. Seul le Dentiste peut lever cette
          suspension.
        </p>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              closeModal()
              navigate('/queue/c4a')
            }}
          >
            {isDentist ? 'Vérifier le dossier' : 'Consulter la fiche'}
          </Button>
          <Button type="button" onClick={closeModal} className="min-w-[144px]">
            Compris
          </Button>
        </div>
      </div>
    </ModalDialog>
  )
}
