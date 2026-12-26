import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { Banner } from '../../components/Banner'
import { Button } from '../../components/Button'
import { useAuth } from '../../hooks/useAuth'
import { markTourSeen } from '../../lib/accessSettings'
import { AuthLayout } from './AuthLayout'

interface TourStep {
  title: string
  description: string
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Navigation du cabinet',
    description: 'Retrouvez la file, l’agenda et les dossiers depuis la navigation de gauche.'
  },
  {
    title: 'File d’attente en direct',
    description: 'Enregistrez les arrivées, gérez les urgences et suivez le passage au fauteuil.'
  },
  {
    title: 'Agenda manuel',
    description:
      'Fixez chaque rendez-vous manuellement : aucune date n’est jamais suggérée automatiquement.'
  },
  {
    title: 'Dossier patient',
    description:
      'Consultez l’anamnèse, les alertes médicales et l’historique clinique en un coup d’œil.'
  },
  {
    title: 'Recherche rapide Ctrl+K',
    description:
      'Appuyez sur Ctrl+K à tout moment pour ouvrir un dossier, un rendez-vous ou une action.'
  }
]

/**
 * A7 · Bienvenue dans Oralia — visite guidée en 5 étapes (Figma 3:14539).
 */
export function WelcomeTourPage(): React.JSX.Element {
  const { user, persona } = useAuth()
  const navigate = useNavigate()
  const [stepIndex, setStepIndex] = useState(0)

  const currentStep = TOUR_STEPS[stepIndex]
  const isLast = stepIndex === TOUR_STEPS.length - 1
  const dots = TOUR_STEPS.map((_, idx) => (idx === stepIndex ? '●' : '○')).join(' ')

  const finishTour = (): void => {
    markTourSeen(user?.id ?? persona.id)
    navigate('/dashboard', { replace: true })
  }

  return (
    <AuthLayout>
      <Compass className="size-5 text-deep" aria-hidden="true" />
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] font-bold leading-[40px] text-ink">Bienvenue dans Oralia</h1>
        <p className="text-[15px] font-medium leading-[22px] text-muted">
          {stepIndex + 1} sur {TOUR_STEPS.length} · {currentStep.description}
        </p>
      </div>

      <Banner
        variant="info"
        title={currentStep.title}
        detail={`${dots} · Visite guidée du poste`}
        action={
          <button
            type="button"
            onClick={finishTour}
            className="cursor-pointer text-[13px] font-bold text-deep hover:underline"
          >
            Passer la visite
          </button>
        }
      />

      <div className="flex flex-col gap-2 sm:flex-row">
        {stepIndex > 0 && (
          <Button
            type="button"
            variant="secondary"
            className="sm:w-40"
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
          >
            Précédent
          </Button>
        )}
        <Button
          type="button"
          fullWidth
          onClick={() => {
            if (isLast) {
              finishTour()
            } else {
              setStepIndex((prev) => prev + 1)
            }
          }}
        >
          {isLast ? 'Commencer' : 'Étape suivante'}
        </Button>
      </div>
    </AuthLayout>
  )
}
