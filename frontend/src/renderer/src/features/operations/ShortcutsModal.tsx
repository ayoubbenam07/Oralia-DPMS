import { useNavigate } from 'react-router-dom'
import { HelpCircle, Keyboard } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { useClinicStore } from '../../hooks/useClinicStore'

interface ShortcutDef {
  keys: string
  label: string
}

const SHORTCUTS: ShortcutDef[] = [
  { keys: 'Ctrl + K', label: 'Recherche globale dans le cabinet' },
  { keys: 'Ctrl + L', label: 'Verrouiller immédiatement la session' },
  { keys: 'Ctrl + Entrée', label: 'Enregistrer le formulaire actif' },
  { keys: 'N', label: 'Nouveau patient' },
  { keys: 'F', label: 'Rechercher un patient' },
  { keys: 'U', label: 'Insérer une urgence en file' },
  { keys: 'A', label: 'Enregistrer une arrivée' },
  { keys: 'P', label: 'Encaissement rapide' },
  { keys: 'T', label: 'Nouvelle tâche d’équipe' },
  { keys: '← / →', label: 'Jour précédent / suivant dans l’agenda' },
  { keys: '1 – 4', label: 'Onglets principaux du dossier patient' },
  { keys: '?', label: 'Afficher ou fermer cette aide' }
]

/**
 * Keyboard shortcuts overlay triggered by `?` or TopBar help button.
 */
export function ShortcutsModal(): React.JSX.Element | null {
  const { isShortcutsOpen, closeShortcuts } = useClinicStore()
  const navigate = useNavigate()

  if (!isShortcutsOpen) return null

  return (
    <ModalDialog open={isShortcutsOpen} onClose={closeShortcuts} maxWidthClass="max-w-[640px]">
      <div className="flex flex-col gap-5 p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-[12px] bg-tint text-deep">
              <Keyboard className="size-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[24px] font-bold leading-[32px] text-ink">Raccourcis clavier</h2>
              <p className="text-[13px] text-muted">
                Commandes rapides disponibles sur ce poste (hors saisie de texte).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeShortcuts}
            className="cursor-pointer rounded-[8px] px-2 py-1 text-[13px] font-semibold text-muted hover:bg-app hover:text-ink"
          >
            Échap
          </button>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between gap-3 rounded-[12px] border border-border bg-app/70 px-3.5 py-2.5"
            >
              <span className="text-[13px] font-medium leading-[18px] text-ink">{item.label}</span>
              <kbd className="shrink-0 rounded-[8px] border border-border bg-card px-2 py-1 text-[12px] font-bold text-deep">
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              closeShortcuts()
              navigate('/help')
            }}
          >
            <HelpCircle className="size-4" />
            Centre d’aide et visite guidée
          </Button>
          <Button type="button" onClick={closeShortcuts}>
            Fermer
          </Button>
        </div>
      </div>
    </ModalDialog>
  )
}
