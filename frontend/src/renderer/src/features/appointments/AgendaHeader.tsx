import { useNavigate } from 'react-router-dom'
import { CalendarClock, ClipboardList, Lock } from 'lucide-react'
import { Button } from '../../components/Button'
import { StatusPill } from '../../components/StatusPill'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { isAssistantReadOnly } from '../../lib/permissions'

interface AgendaHeaderProps {
  title: string
  subtitle: string
  activeView: 'day' | 'week' | 'month'
}

export function AgendaHeader({
  title,
  subtitle,
  activeView
}: AgendaHeaderProps): React.JSX.Element {
  const { persona } = useAuth()
  const { openAppointmentDrawer, waitlistRequests, closures } = useClinicStore()
  const navigate = useNavigate()

  const isAssistant = persona.role === 'ASSISTANT'
  const readOnlyAssistant = isAssistant && isAssistantReadOnly()
  const canBook = !readOnlyAssistant && persona.role !== 'ASSISTANT'

  const tabs: Array<{ id: 'day' | 'week' | 'month'; label: string; path: string }> = [
    { id: 'day', label: 'Jour', path: '/agenda' },
    { id: 'week', label: 'Semaine', path: '/agenda/week' },
    { id: 'month', label: 'Mois', path: '/agenda/month' }
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            {title}
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canBook ? (
            <Button
              type="button"
              onClick={() => openAppointmentDrawer()}
              className="min-w-[164px]"
            >
              Fixer un RDV
            </Button>
          ) : (
            <StatusPill tone="neutral">
              <Lock className="size-3.5" aria-hidden="true" />
              Consultation agenda · Lecture seule
            </StatusPill>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Vue agenda">
          {tabs.map((tab) => {
            const active = activeView === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => navigate(tab.path)}
                className={[
                  'cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-semibold leading-[18px] transition',
                  active
                    ? 'bg-mint text-deep'
                    : 'border border-border bg-card text-ink hover:bg-tint/70 hover:text-deep'
                ].join(' ')}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/agenda/waitlist')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-ink transition hover:bg-tint hover:text-deep"
          >
            <ClipboardList className="size-3.5 text-deep" aria-hidden="true" />
            <span>Liste d’attente RDV</span>
            {waitlistRequests.length > 0 && (
              <span className="rounded-full bg-tint px-1.5 py-0.5 text-[11px] font-bold text-deep">
                {waitlistRequests.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('/agenda/plans')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-ink transition hover:bg-tint hover:text-deep"
          >
            <CalendarClock className="size-3.5 text-deep" aria-hidden="true" />
            <span>Plans de séances</span>
          </button>

          {closures.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('/agenda/closures')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-amber/70 px-3 py-1.5 text-[13px] font-semibold text-amber-text transition hover:bg-amber"
            >
              <span>Fermetures ({closures[0].items.length})</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
