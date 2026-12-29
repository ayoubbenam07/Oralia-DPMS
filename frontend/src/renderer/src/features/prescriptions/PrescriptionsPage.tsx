import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listPatients } from '../../api/patients.api'
import { EmptyState } from '../../components/EmptyState'
import { useAuth } from '../../hooks/useAuth'
import { PrescriptionsTab } from './PrescriptionsTab'

export function PrescriptionsPage(): React.JSX.Element {
  const { user } = useAuth()
  const { data: patients = [] } = useQuery({
    queryKey: ['patients', 'active'],
    queryFn: () => listPatients({ status: 'ACTIVE' })
  })

  const [selectedId, setSelectedId] = useState<string>('')
  const activePatient =
    patients.find((p) => p.id === selectedId) ?? patients[0] ?? null

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold leading-[30px] tracking-[-0.02em] text-ink">
            Ordonnances
          </h1>
          <p className="mt-0.5 text-[13px] text-muted">
            Rédaction, contrôle automatique des allergies et impression A5.
          </p>
        </div>

        {patients.length > 0 && (
          <select
            value={activePatient?.id ?? ''}
            onChange={(e) => setSelectedId(e.target.value)}
            className="h-[36px] min-w-[240px] rounded-[10px] border border-border bg-card px-3 text-[13px] font-semibold text-ink shadow-xs outline-none focus:border-deep"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName} ({p.dossierId})
              </option>
            ))}
          </select>
        )}
      </div>

      {!activePatient ? (
        <div className="rounded-[24px] bg-card p-8 shadow-soft">
          <EmptyState
            title="Aucun patient sélectionné"
            description="Créez un patient pour rédiger une ordonnance."
          />
        </div>
      ) : (
        <PrescriptionsTab
          patient={activePatient}
          isDentist={user?.role === 'DENTIST'}
          staffName={user?.fullName ?? 'Dr. Amine Benali'}
        />
      )}
    </div>
  )
}
