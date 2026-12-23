import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CornerDownLeft, Search } from 'lucide-react'
import { Button } from '../../components/Button'
import { GLOBAL_SEARCH_ITEMS } from '../../data/clinicMockData'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'

const CATEGORY_LABELS: Record<'PATIENTS' | 'APPOINTMENTS' | 'PAYMENTS', string> = {
  PATIENTS: 'Patients',
  APPOINTMENTS: 'Rendez-vous',
  PAYMENTS: 'Paiements'
}

export function GlobalSearchModal(): React.JSX.Element | null {
  const { persona } = useAuth()
  const { isSearchOpen, closeSearch, loadRachidInChair } = useClinicStore()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    return GLOBAL_SEARCH_ITEMS.filter((item) => {
      if (item.rolesAllowed && !item.rolesAllowed.includes(persona.role)) {
        return false
      }
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        CATEGORY_LABELS[item.category].toLowerCase().includes(q)
      )
    })
  }, [persona.role, query])

  const safeSelectedIdx =
    filteredItems.length > 0 ? Math.min(selectedIdx, filteredItems.length - 1) : 0

  useEffect(() => {
    if (!isSearchOpen) return
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeSearch()
      } else if (e.key === 'ArrowDown' && filteredItems.length > 0) {
        e.preventDefault()
        setSelectedIdx((prev) => (prev + 1) % filteredItems.length)
      } else if (e.key === 'ArrowUp' && filteredItems.length > 0) {
        e.preventDefault()
        setSelectedIdx((prev) => (prev - 1 + filteredItems.length) % filteredItems.length)
      } else if (e.key === 'Enter' && filteredItems[safeSelectedIdx]) {
        e.preventDefault()
        const target = filteredItems[safeSelectedIdx]
        if (target.route === '/b5') {
          loadRachidInChair()
        }
        closeSearch()
        navigate(target.route)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [closeSearch, filteredItems, isSearchOpen, loadRachidInChair, navigate, safeSelectedIdx])

  if (!isSearchOpen) return null

  const categories: Array<'PATIENTS' | 'APPOINTMENTS' | 'PAYMENTS'> = [
    'PATIENTS',
    'APPOINTMENTS',
    'PAYMENTS'
  ]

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
        <div className="flex h-[48px] items-center gap-3 rounded-[12px] border border-border bg-app px-3.5 focus-within:border-deep">
          <Search className="size-5 shrink-0 text-muted" />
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

        {filteredItems.length === 0 ? (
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
            <div className="mt-5 flex max-h-[340px] flex-col gap-4 overflow-y-auto">
              {categories.map((cat) => {
                const itemsInCat = filteredItems.filter((i) => i.category === cat)
                if (itemsInCat.length === 0) return null
                return (
                  <div key={cat}>
                    <div className="mb-1.5 px-1 text-[13px] font-semibold text-muted">
                      {CATEGORY_LABELS[cat]}
                    </div>
                    <div className="flex flex-col gap-1">
                      {itemsInCat.map((item) => {
                        const globalIndex = filteredItems.indexOf(item)
                        const isActive = globalIndex === safeSelectedIdx
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setSelectedIdx(globalIndex)}
                            onClick={() => {
                              if (item.route === '/b5') {
                                loadRachidInChair()
                              }
                              closeSearch()
                              navigate(item.route)
                            }}
                            className={[
                              'flex w-full cursor-pointer items-center justify-between rounded-[12px] px-3.5 py-2.5 text-left transition',
                              isActive ? 'bg-tint' : 'hover:bg-app'
                            ].join(' ')}
                          >
                            <div>
                              <div className="text-[15px] font-semibold text-ink">{item.title}</div>
                              <div className="text-[13px] text-muted">{item.subtitle}</div>
                            </div>
                            <CornerDownLeft className="size-4 text-muted" />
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
