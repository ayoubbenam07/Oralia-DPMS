import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  Archive,
  FileUp,
  GitMerge,
  Plus,
  Search,
  UserPlus
} from 'lucide-react'
import { listDuplicatePairs, listPatients } from '../../api/patients.api'
import { AvatarBadge } from '../../components/AvatarBadge'
import { Button } from '../../components/Button'
import { ErrorState } from '../../components/ContentStates'
import { EmptyState } from '../../components/EmptyState'
import { SkeletonCard } from '../../components/Skeleton'
import { StatusPill } from '../../components/StatusPill'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import type { PatientRecord } from '../../types/patients'

type FilterTab = 'ALL' | 'NEW' | 'RISK'

export function PatientsListPage(): React.JSX.Element {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { openDrawer } = useClinicStore()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterTab>('ALL')

  const isAssistant = user?.role === 'ASSISTANT'
  const canManageLifecycle = user?.role === 'DENTIST' || user?.role === 'INFORMATICIENNE'
  const canSeeBalances = user?.role === 'DENTIST' || user?.role === 'RECEPTIONIST'

  const {
    data: allPatients = [],
    isLoading,
    isError,
    refetch
  } = useQuery({
    queryKey: ['patients', 'all'],
    queryFn: () => listPatients({ status: 'ALL' })
  })

  const { data: duplicates = [] } = useQuery({
    queryKey: ['patients', 'duplicates'],
    queryFn: listDuplicatePairs
  })

  const activePatients = useMemo(
    () => allPatients.filter((p) => p.status === 'ACTIVE'),
    [allPatients]
  )
  const archivedCount = useMemo(
    () => allPatients.filter((p) => p.status === 'ARCHIVED').length,
    [allPatients]
  )

  const filtered = useMemo(() => {
    let rows = activePatients
    if (filter === 'NEW') {
      rows = rows.filter((p) => p.isNewPatient)
    } else if (filter === 'RISK') {
      rows = rows.filter((p) => p.hasRiskAlert || p.allergies.length > 0)
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      const qPhone = q.replace(/\s+/g, '')
      rows = rows.filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.dossierId.toLowerCase().includes(q) ||
          p.telephone.replace(/\s+/g, '').includes(qPhone)
      )
    }
    return rows
  }, [activePatients, filter, search])

  const openDossier = (patient: PatientRecord): void => {
    navigate(`/patients/${patient.id}`)
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold leading-[30px] tracking-[-0.02em] text-ink">
            Patients
          </h1>
          <p className="mt-0.5 text-[13px] font-medium text-muted">
            {activePatients.length} dossiers actifs · {archivedCount} archivés
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageLifecycle && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/patients/duplicates')}
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <GitMerge className="size-4 shrink-0" />
                  Doublons ({duplicates.length})
                </span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/patients/import')}
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <FileUp className="size-4 shrink-0" />
                  Import papier
                </span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/patients/archives')}
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <Archive className="size-4 shrink-0" />
                  Archives ({archivedCount})
                </span>
              </Button>
            </>
          )}
          {!isAssistant && (
            <Button size="sm" onClick={() => openDrawer('new-patient')}>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Plus className="size-3.5 shrink-0" />
                Nouveau patient
              </span>
            </Button>
          )}
        </div>
      </div>

      {/* Main Card */}
      <div className="flex flex-col gap-4 rounded-[16px] border border-border bg-card p-4 shadow-soft">
        {/* Search & Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, téléphone ou dossier"
              className="h-[36px] w-full rounded-[10px] border border-border bg-app pr-3 pl-8.5 text-[13px] text-ink outline-none focus:border-deep"
            />
          </div>

          <div className="flex items-center gap-1 rounded-[10px] bg-app p-1">
            {(
              [
                { id: 'ALL', label: 'Tous' },
                { id: 'NEW', label: 'Nouveaux' },
                { id: 'RISK', label: 'À risque' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`h-[28px] rounded-[7px] px-3 text-[12px] font-semibold transition-colors ${
                  filter === tab.id
                    ? 'bg-card text-deep shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* States */}
        {isLoading ? (
          <div className="flex flex-col gap-3">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : isError ? (
          <ErrorState
            title="Impossible de charger les dossiers"
            description="Vérifiez la connexion locale ou réessayez."
            onRetry={() => void refetch()}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<UserPlus className="size-6" />}
            title="Aucun patient trouvé"
            description={
              search
                ? `Aucun dossier ne correspond à « ${search} ».`
                : 'Créez un premier dossier patient pour démarrer.'
            }
            action={
              !isAssistant ? (
                <Button size="sm" onClick={() => openDrawer('new-patient')}>
                  Nouveau patient
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wide text-muted">
                  <th className="py-2 pr-3">Patient</th>
                  <th className="px-2.5 py-2">Dossier</th>
                  <th className="px-2.5 py-2">Téléphone</th>
                  <th className="px-2.5 py-2">Statut</th>
                  <th className="px-2.5 py-2">Dernière visite</th>
                  {canSeeBalances && <th className="px-2.5 py-2 text-right">Solde</th>}
                  <th className="py-2 pl-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[13px]">
                {filtered.map((patient) => (
                  <tr
                    key={patient.id}
                    onClick={() => openDossier(patient)}
                    className="cursor-pointer transition-colors hover:bg-tint/50"
                  >
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <AvatarBadge
                          initials={`${patient.firstName[0] ?? ''}${patient.surname[0] ?? ''}`.toUpperCase()}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-ink">{patient.fullName}</div>
                          <div className="text-[11px] text-muted">
                            {patient.age} ans · {patient.commune}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2.5 py-2.5 font-mono text-[12px] whitespace-nowrap text-muted">
                      {patient.dossierId}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap text-ink">{patient.telephone}</td>
                    <td className="px-2.5 py-2.5">
                      <div className="flex flex-wrap items-center gap-1">
                        {patient.isNewPatient && (
                          <StatusPill tone="violet">Nouveau</StatusPill>
                        )}
                        {patient.anamnesis.isTreatmentSuspended && (
                          <StatusPill tone="rose">Suspendu</StatusPill>
                        )}
                        {(patient.hasRiskAlert || patient.allergies.length > 0) &&
                          !patient.anamnesis.isTreatmentSuspended && (
                            <StatusPill tone="amber">
                              <AlertTriangle className="mr-1 inline size-3" />
                              À risque
                            </StatusPill>
                          )}
                        {!patient.isNewPatient &&
                          !patient.hasRiskAlert &&
                          patient.allergies.length === 0 && (
                            <StatusPill tone="teal">Actif</StatusPill>
                          )}
                      </div>
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap text-[12px] text-muted">
                      {patient.lastVisitAt}
                    </td>
                    {canSeeBalances && (
                      <td className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap text-ink">
                        {patient.remainingBalanceDA > 0
                          ? `${patient.remainingBalanceDA.toLocaleString('fr-FR')} DA`
                          : 'Soldé'}
                      </td>
                    )}
                    <td className="py-2.5 pl-2.5 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation()
                          openDossier(patient)
                        }}
                      >
                        Ouvrir
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
