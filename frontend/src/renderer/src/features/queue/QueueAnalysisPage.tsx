import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../../components/Button'
import { QUEUE_TIMELINE_TODAY } from '../../data/clinicMockData'

export function QueueAnalysisPage(): React.JSX.Element {
  const navigate = useNavigate()

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Analyse de la file
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Mercredi 25 novembre 2026 · Arrivée, passage au fauteuil et sortie
          </p>
        </div>

        <Button type="button" variant="secondary" onClick={() => navigate('/queue')}>
          <ArrowLeft className="size-4" />
          Retour à la file
        </Button>
      </div>

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <h2 className="text-[20px] font-bold leading-[28px] text-ink">Chronologie du jour</h2>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Patient</th>
                <th className="py-3 pr-4">Arrivée</th>
                <th className="py-3 pr-4">Au fauteuil</th>
                <th className="py-3">Sortie</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {QUEUE_TIMELINE_TODAY.map((row) => (
                <tr key={row.id}>
                  <td className="py-3.5 pr-4 font-semibold text-ink">{row.patientName}</td>
                  <td className="py-3.5 pr-4 text-ink tabular-nums">{row.arrivedAt}</td>
                  <td className="py-3.5 pr-4 text-ink tabular-nums">{row.inChairAt}</td>
                  <td
                    className={[
                      'py-3.5 font-semibold tabular-nums',
                      row.exitedAt === '—' ? 'text-muted' : 'text-deep'
                    ].join(' ')}
                  >
                    {row.exitedAt}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
