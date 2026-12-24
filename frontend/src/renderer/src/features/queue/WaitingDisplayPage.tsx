import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useClinicStore } from '../../hooks/useClinicStore'

export function WaitingDisplayPage(): React.JSX.Element {
  const { queue } = useClinicStore()
  const navigate = useNavigate()

  const activeTicket = queue[0]?.ticketNumber ?? 'A-014'
  const nextTickets = queue.slice(1, 4).map((item) => item.ticketNumber)

  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-[18px] font-bold text-deep">Oralia · Cabinet Dr. Benali</span>
        <div className="flex items-center gap-4">
          <span className="text-[20px] font-semibold text-muted tabular-nums">10:42</span>
          <button
            type="button"
            onClick={() => navigate('/queue')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft className="size-4" />
            Quitter l’affichage
          </button>
        </div>
      </div>

      <div className="mx-auto my-8 w-full max-w-[780px] rounded-[24px] bg-card p-12 shadow-card">
        <p className="text-[18px] font-medium text-muted">Salle d’attente</p>
        <p className="mt-6 text-[24px] font-bold text-ink">Ticket appelé</p>
        <div className="mt-2 text-[88px] font-bold leading-none tracking-[-0.03em] text-deep">
          {activeTicket}
        </div>
        <p className="mt-4 text-[18px] font-medium text-muted">
          Veuillez vous présenter au guichet.
        </p>

        <div className="mt-10 border-t border-border pt-6">
          <p className="text-[14px] font-bold text-ink">Prochains tickets</p>
          <div className="mt-2 flex flex-wrap gap-6 text-[22px] font-bold text-deep">
            {(nextTickets.length > 0 ? nextTickets : ['A-015', 'A-016', 'A-017']).map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </div>
      </div>

      <div />
    </div>
  )
}
