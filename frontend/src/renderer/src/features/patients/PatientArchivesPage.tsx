import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArchiveRestore, ArrowLeft } from 'lucide-react'
import { listPatients, setPatientStatus } from '../../api/patients.api'
import { AvatarBadge } from '../../components/AvatarBadge'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { StatusPill } from '../../components/StatusPill'
import { useClinicStore } from '../../hooks/useClinicStore'

export function PatientArchivesPage(): React.JSX.Element {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { showToast } = useClinicStore()

  const { data: archived = [] } = useQuery({
    queryKey: ['patients', 'archived'],
    queryFn: () => listPatients({ status: 'ARCHIVED' })
  })

  const restoreMutation = useMutation({
    mutationFn: (patientId: string) => setPatientStatus(patientId, 'ACTIVE'),
    onSuccess: (patient) => {
      void queryClient.invalidateQueries({ queryKey: ['patients'] })
      showToast({ title: `Dossier ${patient.fullName} réactivé`, variant: 'success' })
    }
  })

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-5 pb-8">
      <div>
        <button
          type="button"
          onClick={() => navigate('/patients')}
          className="mb-1.5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-deep hover:underline"
        >
          <ArrowLeft className="size-3.5" />
          Retour aux patients
        </button>
        <h1 className="text-[24px] font-bold leading-[30px] tracking-[-0.02em] text-ink">
          Archives et patients inactifs
        </h1>
        <p className="mt-0.5 text-[13px] text-muted">
          Dossiers clôturés ou inactifs conservés en lecture seule avec réactivation possible.
        </p>
      </div>

      <div className="rounded-[16px] border border-border bg-card p-5 shadow-soft">
        {archived.length === 0 ? (
          <EmptyState
            title="Aucun dossier archivé"
            description="Les dossiers archivés apparaîtront ici."
          />
        ) : (
          <div className="divide-y divide-border">
            {archived.map((patient) => (
              <div
                key={patient.id}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div className="flex items-center gap-3">
                  <AvatarBadge
                    initials={`${patient.firstName[0] ?? ''}${patient.surname[0] ?? ''}`.toUpperCase()}
                    size="sm"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{patient.fullName}</span>
                      <StatusPill tone="neutral">Archivé</StatusPill>
                    </div>
                    <div className="text-[13px] text-muted">
                      {patient.dossierId} · {patient.telephone} · Dernière visite :{' '}
                      {patient.lastVisitAt}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/patients/${patient.id}`)}
                  >
                    Consulter
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={restoreMutation.isPending}
                    onClick={() => restoreMutation.mutate(patient.id)}
                  >
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <ArchiveRestore className="size-4 shrink-0" />
                      Réactiver
                    </span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
