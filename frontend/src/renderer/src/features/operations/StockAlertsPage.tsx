import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../../components/Button'
import { StatusPill } from '../../components/StatusPill'
import { STOCK_ALERTS } from '../../data/clinicMockData'
import { useClinicStore } from '../../hooks/useClinicStore'

export function StockAlertsPage(): React.JSX.Element {
  const { showToast } = useClinicStore()
  const navigate = useNavigate()

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Alertes stock et péremption
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Trois articles à surveiller avant la prochaine commande.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button type="button" variant="secondary" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="size-4" />
            Vue d’ensemble
          </Button>
          <Button
            type="button"
            onClick={() => showToast('Bon de commande brouillon préparé pour 3 articles.')}
            className="min-w-[173px]"
          >
            Commander
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {STOCK_ALERTS.map((item) => (
          <section
            key={item.id}
            className="flex flex-col justify-between rounded-[24px] bg-card p-6 shadow-soft"
          >
            <div>
              <h2 className="text-[20px] font-bold leading-[28px] text-ink">{item.title}</h2>
              <div className="mt-4">
                <StatusPill tone="amber">{item.statusLabel}</StatusPill>
              </div>
            </div>
            <p className="mt-6 text-[15px] font-medium text-muted">{item.quantityLabel}</p>
          </section>
        ))}
      </div>
    </div>
  )
}
