import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Compass, Keyboard } from 'lucide-react'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { Input } from '../../components/Input'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { resetTourSeen } from '../../lib/accessSettings'
import { can } from '../../lib/permissions'
import { AdminSubnav } from './AdminSubnav'

interface HelpTopic {
  id: string
  title: string
  summary: string
  action?: () => void
}

/**
 * M13 · Administration · Aide, tutoriels et raccourcis (Figma 5:34032).
 */
export function HelpCenterPage(): React.JSX.Element {
  const { user, persona } = useAuth()
  const { openShortcuts } = useClinicStore()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const isDentistAdmin = can(persona.role, 'settings')

  const topics: HelpTopic[] = useMemo(
    () => [
      {
        id: 'queue',
        title: 'File d’attente',
        summary: 'Enregistrer une arrivée et appeler au fauteuil.',
        action: () => navigate('/queue')
      },
      {
        id: 'agenda',
        title: 'Agenda',
        summary: 'Saisir manuellement la date choisie.',
        action: () => navigate('/agenda')
      },
      {
        id: 'dossier',
        title: 'Dossier',
        summary: 'Naviguer entre les onglets et retrouver une séance.',
        action: () => navigate('/patients')
      },
      {
        id: 'shortcuts',
        title: 'Raccourcis clavier',
        summary: 'Ctrl+K pour chercher • Ctrl+L pour verrouiller.',
        action: () => openShortcuts()
      }
    ],
    [navigate, openShortcuts]
  )

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return topics
    return topics.filter(
      (t) => t.title.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q)
    )
  }, [query, topics])

  const handleReplayTour = (): void => {
    resetTourSeen(user?.id ?? persona.id)
    navigate('/welcome')
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[13px] font-semibold leading-[18px] text-deep">Administration</p>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Aide, tutoriels et raccourcis
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Retrouvez les réponses aux questions du quotidien.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button type="button" variant="secondary" onClick={openShortcuts}>
            <Keyboard className="size-4" />
            Raccourcis (?)
          </Button>
          <Button type="button" onClick={handleReplayTour}>
            <Compass className="size-4" />
            Revoir la visite guidée
          </Button>
        </div>
      </header>

      {isDentistAdmin && <AdminSubnav />}

      <section className="max-w-[660px] rounded-[24px] bg-card p-6 shadow-soft">
        <Input
          label="Recherche"
          kind="search"
          surface="app"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un sujet ou un raccourci"
        />

        <div className="mt-4 divide-y divide-border">
          {filteredTopics.length === 0 ? (
            <div className="pt-4">
              <EmptyState
                variant="empty"
                title="Aucun sujet trouvé"
                description="Essayez un autre mot-clé comme file, agenda ou Ctrl+K."
                className="p-0 shadow-none"
              />
            </div>
          ) : (
            filteredTopics.map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={topic.action}
                className="flex w-full cursor-pointer flex-col items-start gap-0.5 py-3 text-left transition hover:bg-app/60"
              >
                <span className="text-[15px] font-bold leading-[22px] text-ink">{topic.title}</span>
                <span className="text-[13px] font-medium leading-[18px] text-muted">
                  {topic.summary}
                </span>
              </button>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
