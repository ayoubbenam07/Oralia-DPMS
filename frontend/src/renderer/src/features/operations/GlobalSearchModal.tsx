import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, CornerDownLeft, Search } from 'lucide-react'
import { Button } from '../../components/Button'
import { GLOBAL_SEARCH_ITEMS } from '../../data/clinicMockData'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { can, isAssistantReadOnly, type PermissionZone } from '../../lib/permissions'
import type { ActiveDrawer, SearchResultItem } from '../../types/clinic'

type SearchCategory = 'PATIENTS' | 'APPOINTMENTS' | 'PAYMENTS' | 'ACTIONS' | 'PAGES'

interface ExtendedSearchItem {
  id: string
  category: SearchCategory
  title: string
  subtitle: string
  route?: string
  drawer?: ActiveDrawer
  requiredZone?: PermissionZone
  hideWhenReadOnlyAssistant?: boolean
}

const CATEGORY_LABELS: Record<SearchCategory, string> = {
  PATIENTS: 'Patients',
  APPOINTMENTS: 'Rendez-vous',
  PAYMENTS: 'Paiements',
  ACTIONS: 'Actions rapides',
  PAGES: 'Pages du cabinet'
}

const RECENT_STORAGE_KEY = 'oralia_recent_searches'

function readRecentIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

function saveRecentId(id: string): string[] {
  const next = [id, ...readRecentIds().filter((x) => x !== id)].slice(0, 4)
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
  return next
}

function mapBaseZone(item: SearchResultItem): PermissionZone {
  if (item.category === 'PAYMENTS') return 'payments_one'
  if (item.category === 'APPOINTMENTS') return 'agenda'
  return 'patients_identity'
}

const QUICK_ACTION_ITEMS: ExtendedSearchItem[] = [
  {
    id: 'act-arrival',
    category: 'ACTIONS',
    title: 'Enregistrer une arrivée',
    subtitle: 'File d’attente · Raccourci A',
    drawer: 'arrival',
    requiredZone: 'queue',
    hideWhenReadOnlyAssistant: true
  },
  {
    id: 'act-emergency',
    category: 'ACTIONS',
    title: 'Insérer une urgence',
    subtitle: 'Passage prioritaire · Raccourci U',
    drawer: 'emergency',
    requiredZone: 'queue',
    hideWhenReadOnlyAssistant: true
  },
  {
    id: 'act-new-patient',
    category: 'ACTIONS',
    title: 'Nouveau patient',
    subtitle: 'Créer un dossier · Raccourci N',
    drawer: 'new-patient',
    requiredZone: 'patients_identity',
    hideWhenReadOnlyAssistant: true
  },
  {
    id: 'act-new-rdv',
    category: 'ACTIONS',
    title: 'Fixer un rendez-vous',
    subtitle: 'Saisie manuelle · Agenda',
    drawer: 'new-appointment',
    requiredZone: 'agenda',
    hideWhenReadOnlyAssistant: true
  }
]

const PAGE_SEARCH_ITEMS: ExtendedSearchItem[] = [
  {
    id: 'page-overview',
    category: 'PAGES',
    title: 'Vue d’ensemble',
    subtitle: 'Tableau de bord du jour',
    route: '/dashboard',
    requiredZone: 'overview'
  },
  {
    id: 'page-queue',
    category: 'PAGES',
    title: 'File d’attente',
    subtitle: 'Salle d’attente et passage au fauteuil',
    route: '/queue',
    requiredZone: 'queue'
  },
  {
    id: 'page-agenda',
    category: 'PAGES',
    title: 'Agenda & RDV',
    subtitle: 'Planning manuel du cabinet',
    route: '/agenda',
    requiredZone: 'agenda'
  },
  {
    id: 'page-agenda-waitlist',
    category: 'PAGES',
    title: 'Liste d’attente de rendez-vous',
    subtitle: 'Demandes de créneaux libérés',
    route: '/agenda/waitlist',
    requiredZone: 'agenda'
  },
  {
    id: 'page-agenda-plans',
    category: 'PAGES',
    title: 'Plan de séances',
    subtitle: 'Progression des séances et dates manuelles',
    route: '/agenda/plans',
    requiredZone: 'agenda'
  },
  {
    id: 'page-agenda-closures',
    category: 'PAGES',
    title: 'Fermeture exceptionnelle',
    subtitle: 'Congés et rendez-vous à reprogrammer',
    route: '/agenda/closures',
    requiredZone: 'agenda'
  },
  {
    id: 'page-users',
    category: 'PAGES',
    title: 'Administration · Utilisateurs',
    subtitle: 'Comptes et réinitialisations',
    route: '/settings/users',
    requiredZone: 'users'
  },
  {
    id: 'page-permissions',
    category: 'PAGES',
    title: 'Administration · Droits et permissions',
    subtitle: 'Matrice d’accès par rôle',
    route: '/settings/permissions',
    requiredZone: 'settings'
  },
  {
    id: 'page-appearance',
    category: 'PAGES',
    title: 'Administration · Apparence',
    subtitle: 'Densité, texte et animations',
    route: '/settings/appearance',
    requiredZone: 'settings'
  },
  {
    id: 'page-security',
    category: 'PAGES',
    title: 'Administration · Sécurité',
    subtitle: 'Verrouillage et politique de mot de passe',
    route: '/settings/security',
    requiredZone: 'settings'
  },
  {
    id: 'page-help',
    category: 'PAGES',
    title: 'Aide, tutoriels et raccourcis',
    subtitle: 'Centre d’aide du cabinet',
    route: '/help',
    requiredZone: 'overview'
  }
]

/**
 * N1 · Recherche globale (Ctrl+K) matching Figma 09 États & erreurs (5:48450–5:49676).
 */
export function GlobalSearchModal(): React.JSX.Element | null {
  const { persona } = useAuth()
  const { isSearchOpen, closeSearch, openDrawer, loadRachidInChair } = useClinicStore()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [recentIds, setRecentIds] = useState<string[]>(readRecentIds)

  const allAllowedItems = useMemo<ExtendedSearchItem[]>(() => {
    const readOnlyAssistant = persona.role === 'ASSISTANT' && isAssistantReadOnly()

    const baseItems: ExtendedSearchItem[] = GLOBAL_SEARCH_ITEMS.map((item) => {
      const subtitle =
        item.id === 'sr-karim' && persona.role === 'ASSISTANT'
          ? 'Dossier P-0024 · lecture seule'
          : item.subtitle
      return {
        id: item.id,
        category: item.category,
        title: item.title,
        subtitle,
        route: item.route,
        requiredZone: mapBaseZone(item)
      }
    })

    const combined = [...baseItems, ...QUICK_ACTION_ITEMS, ...PAGE_SEARCH_ITEMS]

    return combined.filter((item) => {
      if (item.hideWhenReadOnlyAssistant && readOnlyAssistant) return false
      if (persona.role === 'INFORMATICIENNE' && item.category === 'PAYMENTS') return false
      if (item.requiredZone && !can(persona.role, item.requiredZone)) return false
      return true
    })
  }, [persona.role])

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allAllowedItems
    return allAllowedItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        CATEGORY_LABELS[item.category].toLowerCase().includes(q)
    )
  }, [allAllowedItems, query])

  const recentItems = useMemo(() => {
    if (query.trim()) return []
    return recentIds
      .map((id) => allAllowedItems.find((item) => item.id === id))
      .filter((item): item is ExtendedSearchItem => Boolean(item))
  }, [allAllowedItems, query, recentIds])

  const flatNavigationList = useMemo(() => {
    if (query.trim()) return filteredItems
    const seen = new Set(recentItems.map((i) => i.id))
    return [...recentItems, ...filteredItems.filter((i) => !seen.has(i.id))]
  }, [filteredItems, query, recentItems])

  const safeSelectedIdx =
    flatNavigationList.length > 0 ? Math.min(selectedIdx, flatNavigationList.length - 1) : 0

  const handleSelectItem = (target: ExtendedSearchItem): void => {
    setRecentIds(saveRecentId(target.id))
    closeSearch()
    setQuery('')
    if (target.drawer) {
      openDrawer(target.drawer)
      return
    }
    if (target.route === '/b5') {
      loadRachidInChair()
    }
    if (target.route) {
      navigate(target.route)
    }
  }

  useEffect(() => {
    if (!isSearchOpen) return
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeSearch()
      } else if (e.key === 'ArrowDown' && flatNavigationList.length > 0) {
        e.preventDefault()
        setSelectedIdx((prev) => (prev + 1) % flatNavigationList.length)
      } else if (e.key === 'ArrowUp' && flatNavigationList.length > 0) {
        e.preventDefault()
        setSelectedIdx((prev) => (prev - 1 + flatNavigationList.length) % flatNavigationList.length)
      } else if (e.key === 'Enter' && flatNavigationList[safeSelectedIdx]) {
        e.preventDefault()
        handleSelectItem(flatNavigationList[safeSelectedIdx])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closeSearch, flatNavigationList, isSearchOpen, safeSelectedIdx])

  if (!isSearchOpen) return null

  const categories: SearchCategory[] = ['PATIENTS', 'APPOINTMENTS', 'PAYMENTS', 'ACTIONS', 'PAGES']
  const recentIdSet = new Set(recentItems.map((i) => i.id))

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/20 px-4 pt-[12vh] backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Recherche globale"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSearch()
      }}
    >
      <div className="w-full max-w-[680px] rounded-[24px] bg-card p-6 shadow-card">
        <div className="flex h-[48px] items-center gap-3 rounded-[12px] border border-border bg-app px-3.5 focus-within:border-2 focus-within:border-deep focus-within:bg-card">
          <Search className="size-5 shrink-0 text-muted" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelectedIdx(0)
            }}
            placeholder="Rechercher dans le cabinet…"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
          />
          <button
            type="button"
            onClick={closeSearch}
            className="cursor-pointer rounded-[8px] px-2 py-1 text-[13px] font-semibold text-muted hover:bg-card hover:text-ink"
          >
            Échap
          </button>
        </div>

        {flatNavigationList.length === 0 ? (
          <div className="mt-6 flex flex-col items-start gap-3">
            <h2 className="text-[24px] font-bold leading-[32px] text-ink">Aucun résultat</h2>
            <p className="text-[15px] text-muted">
              Vérifiez le nom, le numéro de dossier ou le rendez-vous.
            </p>
            <Button
              type="button"
              onClick={() => {
                setQuery('')
                setSelectedIdx(0)
              }}
              className="mt-1"
            >
              Effacer la recherche
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-5 flex max-h-[360px] flex-col gap-4 overflow-y-auto pr-1">
              {recentItems.length > 0 && (
                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 px-1 text-[13px] font-semibold text-muted">
                    <Clock className="size-3.5" aria-hidden="true" />
                    <span>Récents</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    {recentItems.map((item) => {
                      const idx = flatNavigationList.indexOf(item)
                      const isActive = idx === safeSelectedIdx
                      return (
                        <button
                          key={`recent-${item.id}`}
                          type="button"
                          onMouseEnter={() => setSelectedIdx(idx)}
                          onClick={() => handleSelectItem(item)}
                          className={[
                            'flex w-full cursor-pointer items-center justify-between rounded-[12px] px-3.5 py-2.5 text-left transition',
                            isActive ? 'bg-tint' : 'hover:bg-app'
                          ].join(' ')}
                        >
                          <div>
                            <div className="text-[15px] font-semibold text-ink">{item.title}</div>
                            <div className="text-[13px] text-muted">{item.subtitle}</div>
                          </div>
                          <CornerDownLeft className="size-4 text-muted" aria-hidden="true" />
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {categories.map((cat) => {
                const itemsInCat = filteredItems.filter(
                  (i) => i.category === cat && (query.trim() || !recentIdSet.has(i.id))
                )
                if (itemsInCat.length === 0) return null
                return (
                  <div key={cat}>
                    <div className="mb-1.5 px-1 text-[13px] font-semibold text-muted">
                      {CATEGORY_LABELS[cat]}
                    </div>
                    <div className="flex flex-col gap-1">
                      {itemsInCat.map((item) => {
                        const globalIndex = flatNavigationList.indexOf(item)
                        const isActive = globalIndex === safeSelectedIdx
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setSelectedIdx(globalIndex)}
                            onClick={() => handleSelectItem(item)}
                            className={[
                              'flex w-full cursor-pointer items-center justify-between rounded-[12px] px-3.5 py-2.5 text-left transition',
                              isActive ? 'bg-tint' : 'hover:bg-app'
                            ].join(' ')}
                          >
                            <div>
                              <div className="text-[15px] font-semibold text-ink">{item.title}</div>
                              <div className="text-[13px] text-muted">{item.subtitle}</div>
                            </div>
                            <CornerDownLeft className="size-4 text-muted" aria-hidden="true" />
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mt-4 border-t border-border pt-3 text-[13px] text-muted">
              ↑ ↓ Parcourir · Entrée Ouvrir · Échap Fermer
            </div>
          </>
        )}
      </div>
    </div>
  )
}
