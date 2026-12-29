import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CheckCircle2, GitMerge } from 'lucide-react'
import {
  listDuplicatePairs,
  listPatients,
  mergeDuplicatePatients
} from '../../api/patients.api'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { StatusPill } from '../../components/StatusPill'
import { useClinicStore } from '../../hooks/useClinicStore'

export function DuplicateMergePage(): React.JSX.Element {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { showToast } = useClinicStore()

  const { data: pairs = [] } = useQuery({
    queryKey: ['patients', 'duplicates'],
    queryFn: listDuplicatePairs
  })
  const { data: patients = [] } = useQuery({
    queryKey: ['patients', 'all'],
    queryFn: () => listPatients({ status: 'ALL' })
  })

  const mergeMutation = useMutation({
    mutationFn: ({
      pairId,
      primaryId,
      secondaryId
    }: {
      pairId: string
      primaryId: string
      secondaryId: string
    }) => mergeDuplicatePatients(pairId, primaryId, secondaryId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['patients'] })
      showToast({ title: 'Dossiers fusionnés avec succès', variant: 'success' })
    }
  })

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-5 pb-8">
      <div className="flex items-center justify-between gap-4">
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
            Fusion de doublons
          </h1>
          <p className="mt-0.5 text-[13px] text-muted">
            Consolidez les fiches patients en double tout en conservant l’historique clinique.
          </p>
        </div>
      </div>

      {pairs.length === 0 ? (
        <div className="rounded-[16px] border border-border bg-card p-8 shadow-soft">
          <EmptyState
            icon={<CheckCircle2 className="size-6 text-deep" />}
            title="Aucun doublon à fusionner"
            description="Tous les dossiers patients détectés sont déjà consolidés."
          />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {pairs.map((pair) => {
            const primary = patients.find((p) => p.id === pair.primaryId)
            const secondary = patients.find((p) => p.id === pair.secondaryId)
            if (!primary || !secondary) return null

            return (
              <div
                key={pair.id}
                className="flex flex-col gap-4 rounded-[16px] border border-border bg-card p-5 shadow-soft"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <StatusPill tone={pair.confidence === 'HIGH' ? 'amber' : 'neutral'}>
                      Confiance {pair.confidence === 'HIGH' ? 'élevée' : 'moyenne'}
                    </StatusPill>
                    <span className="text-[13px] font-semibold text-ink">{pair.reason}</span>
                  </div>
                  <Button
                    size="sm"
                    disabled={mergeMutation.isPending}
                    onClick={() =>
                      mergeMutation.mutate({
                        pairId: pair.id,
                        primaryId: primary.id,
                        secondaryId: secondary.id
                      })
                    }
                  >
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <GitMerge className="size-4 shrink-0" />
                      Fusionner vers {primary.dossierId}
                    </span>
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-[16px] border border-deep/30 bg-tint p-4">
                    <div className="text-[12px] font-bold uppercase text-deep">
                      Dossier principal conservé
                    </div>
                    <div className="mt-1 text-[16px] font-bold text-ink">{primary.fullName}</div>
                    <div className="text-[13px] text-muted">
                      {primary.dossierId} · {primary.telephone}
                    </div>
                    <div className="mt-2 text-[13px] text-ink">
                      {primary.clinicalHistory.length} actes · {primary.imaging.length} clichés ·{' '}
                      {primary.allergies.length} allergie(s)
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-border bg-app p-4">
                    <div className="text-[12px] font-bold uppercase text-muted">
                      Doublon à fusionner
                    </div>
                    <div className="mt-1 text-[16px] font-bold text-ink">{secondary.fullName}</div>
                    <div className="text-[13px] text-muted">
                      {secondary.dossierId} · {secondary.telephone}
                    </div>
                    <div className="mt-2 text-[13px] text-muted">
                      {secondary.clinicalHistory.length} actes · {secondary.imaging.length}{' '}
                      clichés
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
