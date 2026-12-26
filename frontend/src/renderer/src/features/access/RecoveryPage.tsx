import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { Banner } from '../../components/Banner'
import { Button } from '../../components/Button'
import { useAuth } from '../../hooks/useAuth'
import {
  getUnsavedDrafts,
  setUnsavedDrafts,
  type UnsavedDraftEntry
} from '../../lib/accessSettings'
import { AuthLayout } from './AuthLayout'

const DEMO_UNSAVED_ENTRY: UnsavedDraftEntry = {
  id: 'draft-rachid-note',
  label: 'Note de séance de Rachid Kaci · dernière modification à 10:42.',
  route: '/b5',
  updatedAt: '10:42'
}

/**
 * A6 / A6b · Reprise après coupure (Figma 3:14505 & 3:14522).
 */
export function RecoveryPage(): React.JSX.Element {
  const { dismissRecoveryCheck } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const presetMode = (location.state as { mode?: 'verified' | 'incomplete' } | null)?.mode

  const [drafts, setDrafts] = useState<UnsavedDraftEntry[]>(() => {
    const stored = getUnsavedDrafts()
    if (presetMode === 'incomplete' && stored.length === 0) {
      return [DEMO_UNSAVED_ENTRY]
    }
    return presetMode === 'verified' ? [] : stored
  })

  const hasUnsaved = drafts.length > 0

  const handleContinueVerified = (): void => {
    dismissRecoveryCheck()
    navigate('/dashboard', { replace: true })
  }

  const handleResumeDraft = (draft: UnsavedDraftEntry): void => {
    dismissRecoveryCheck()
    navigate(draft.route, { replace: true })
  }

  const handleDiscardDrafts = (): void => {
    setUnsavedDrafts([])
    setDrafts([])
    dismissRecoveryCheck()
    navigate('/dashboard', { replace: true })
  }

  return (
    <AuthLayout>
      <ShieldCheck className="size-5 text-deep" aria-hidden="true" />
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] font-bold leading-[40px] text-ink">Reprise après coupure</h1>
        <p className="text-[15px] font-medium leading-[22px] text-muted">
          {hasUnsaved
            ? 'Le dernier enregistrement est intact. Une saisie n’a pas été enregistrée avant la coupure.'
            : 'La base locale a été vérifiée après le redémarrage du poste.'}
        </p>
      </div>

      {hasUnsaved ? (
        <>
          <div className="flex flex-col gap-2.5">
            {drafts.map((draft) => (
              <Banner
                key={draft.id}
                variant="warning"
                title={
                  drafts.length === 1
                    ? '1 saisie à reprendre'
                    : `${drafts.length} saisies à reprendre`
                }
                detail={draft.label}
              />
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <Button type="button" fullWidth onClick={() => handleResumeDraft(drafts[0])}>
              Reprendre la saisie
            </Button>
            <Button type="button" variant="ghost" fullWidth onClick={handleDiscardDrafts}>
              Ignorer et revenir à l’accueil
            </Button>
          </div>
        </>
      ) : (
        <>
          <Banner
            variant="info"
            title="Dernier enregistrement vérifié ✓"
            detail="Aucune donnée perdue. Dernier enregistrement à 10:42."
          />
          <Button type="button" fullWidth onClick={handleContinueVerified}>
            Revenir à l’accueil
          </Button>
        </>
      )}
    </AuthLayout>
  )
}
