import { useMemo, useState } from 'react'
import { Lock, Search, ScrollText } from 'lucide-react'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_ACTIVITY_LOG } from '../../data/adminSystemMockData'
import { SystemTabs } from './SystemTabs'

export function ActivityLogPage(): React.JSX.Element {
  const [search, setSearch] = useState('')

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return INITIAL_ACTIVITY_LOG
    return INITIAL_ACTIVITY_LOG.filter(
      (row) =>
        row.user.toLowerCase().includes(query) ||
        row.action.toLowerCase().includes(query) ||
        row.target.toLowerCase().includes(query) ||
        row.result.toLowerCase().includes(query)
    )
  }, [search])

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div>
        <div className="text-[13px] font-semibold text-muted">Administration</div>
        <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Journal d’activité
        </h1>
        <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
          Consultez les opérations enregistrées. Le journal est en lecture seule.
        </p>
      </div>

      <SystemTabs />

      <div className="flex items-center gap-2.5 rounded-[16px] border border-border bg-card px-4 py-3 text-[14px] font-medium text-muted">
        <Lock className="size-4 shrink-0 text-deep" />
        <span>Les écritures du journal ne peuvent être ni modifiées ni supprimées.</span>
      </div>

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-[12px] bg-tint text-deep">
              <ScrollText className="size-4" />
            </div>
            <h2 className="text-[20px] font-bold leading-[28px] text-ink">Opérations récentes</h2>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer par utilisateur ou action…"
              className="h-[38px] w-[260px] rounded-[12px] border border-border bg-app pl-9 pr-3 text-[14px] text-ink outline-none placeholder:text-muted focus:border-deep"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Heure</th>
                <th className="py-3 pr-4">Utilisateur</th>
                <th className="py-3 pr-4">Action</th>
                <th className="py-3 pr-4">Objet</th>
                <th className="py-3 text-right">Résultat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[14px] text-muted">
                    Aucune opération trouvée.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id}>
                    <td className="py-3.5 pr-4 whitespace-nowrap text-ink tabular-nums">
                      {row.date}
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap text-muted tabular-nums">
                      {row.time}
                    </td>
                    <td className="py-3.5 pr-4 font-semibold text-ink">{row.user}</td>
                    <td className="py-3.5 pr-4 text-ink">{row.action}</td>
                    <td className="py-3.5 pr-4 text-muted">{row.target}</td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <StatusPill tone={row.tone}>{row.result}</StatusPill>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
