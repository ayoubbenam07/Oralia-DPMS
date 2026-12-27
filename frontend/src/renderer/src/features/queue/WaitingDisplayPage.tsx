import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { useClinicStore } from '../../hooks/useClinicStore'

export function WaitingDisplayPage(): React.JSX.Element {
  const { queue } = useClinicStore()
  const navigate = useNavigate()
  const [ticketOffset, setTicketOffset] = useState(0)

  const tickets = queue.length > 0 ? queue.map((item) => item.ticketNumber) : ['A-014', 'A-015']
  const safeOffset = ticketOffset % tickets.length
  const orderedTickets = [...tickets.slice(safeOffset), ...tickets.slice(0, safeOffset)]

  const activeTicket = orderedTickets[0] ?? 'A-014'
  const nextTickets = orderedTickets.slice(1, 4)

  return (
    <div className="flex min-h-screen flex-col justify-between bg-app px-10 py-8 text-ink">
      <div className="flex items-center justify-between">
        <span className="text-[18px] font-bold text-deep">Oralia · Cabinet Dr. Benali</span>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setTicketOffset((prev) => prev + 1)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-[10px] border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-deep opacity-70 transition hover:bg-tint hover:opacity-100"
          >
            <span>Ticket suivant</span>
            <ChevronRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/queue')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-muted opacity-70 transition hover:text-ink hover:opacity-100"
          >
            <ArrowLeft className="size-4" />
            Quitter l’affichage
          </button>
          <span className="text-[20px] font-semibold text-muted tabular-nums">10:42</span>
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
