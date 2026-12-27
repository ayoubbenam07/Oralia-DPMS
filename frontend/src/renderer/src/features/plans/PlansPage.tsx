import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileCheck2, Printer, Plus } from 'lucide-react'
import {
  createCareSheet,
  createEstimate,
  getEstimates,
  getPlanActs,
  transitionEstimate,
  type EstimateStatus
} from '../../api/plans.api'
import { searchFinancePatients } from '../../api/finance.api'
import { Button } from '../../components/Button'
import { useAuth } from '../../hooks/useAuth'
import { formatFrenchApiError } from '../../lib/apiError'
import { ModuleWorkspacePage } from '../operations/ModuleWorkspacePage'

const today = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(new Date())
const daysAgo = (days: number): string => {
  const date = new Date(`${today()}T12:00:00`)
  date.setDate(date.getDate() - days)
  return date.toISOString().slice(0, 10)
}
const money = (value: number): string => `${new Intl.NumberFormat('fr-DZ').format(value)} DA`
const statusLabels: Record<EstimateStatus, string> = {
  DRAFT: 'Brouillon',
  PRESENTED: 'Présenté',
  ACCEPTED: 'Accepté',
  REJECTED: 'Refusé',
  WITHDRAWN: 'Retiré',
  EXPIRED: 'Expiré'
}
const categories = [
  'SOINS_CONSERVATEURS',
  'ORTHOPEDIE_DENTO_FACIALE',
  'IMPLANTS',
  'CHIRURGIE',
  'PARODONTOLOGIE',
  'PROTHESE_FIXE',
  'PROTHESE_AMOVIBLE',
  'BLANCHIMENT',
  'TRAITEMENT_MEDICAMENTEUX'
]

export function PlansPage(): React.JSX.Element {
  const { persona } = useAuth()
  const [view, setView] = useState<'estimates' | 'care-sheet'>('estimates')
  const [search, setSearch] = useState('')
  const [selectedPatient, setSelectedPatient] = useState('')
  const [workCategory, setWorkCategory] = useState(categories[0])
  const [description, setDescription] = useState('')
  const [totalPrice, setTotalPrice] = useState('')
  const [actId, setActId] = useState('')
  const [sessionDate, setSessionDate] = useState(today())
  const [organism, setOrganism] = useState('')
  const [prepared, setPrepared] = useState<{
    patient: string
    act: string
    category: string
    date: string
    organism: string
  } | null>(null)
  const queryClient = useQueryClient()
  const patients = useQuery({
    queryKey: ['plan-patients', search],
    queryFn: () => searchFinancePatients(search),
    enabled: search.trim().length > 1
  })
  const from = useMemo(() => daysAgo(29), [])
  const estimates = useQuery({
    queryKey: ['estimates', from, today()],
    queryFn: () => getEstimates(from, today()),
    enabled: persona.role === 'DENTIST' || persona.role === 'INFORMATICIENNE'
  })
  const acts = useQuery({
    queryKey: ['plan-acts'],
    queryFn: getPlanActs,
    enabled: view === 'care-sheet'
  })
  const selectedAct = acts.data?.find((act) => act.id === actId) ?? acts.data?.[0]
  const createEstimateMutation = useMutation({
    mutationFn: () =>
      createEstimate({
        patientId: selectedPatient,
        workCategory,
        description: description.trim(),
        totalPriceDA: Number(totalPrice)
      }),
    onSuccess: () => {
      setDescription('')
      setTotalPrice('')
      void queryClient.invalidateQueries({ queryKey: ['estimates'] })
    }
  })
  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status
    }: {
      id: string
      status: EstimateStatus | 'STARTED' | 'COMPLETED'
    }) => transitionEstimate(id, status),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['estimates'] })
  })
  const careSheetMutation = useMutation({
    mutationFn: () =>
      createCareSheet({
        patientId: selectedPatient,
        actId: selectedAct?.id ?? '',
        sessionDate,
        organism: organism.trim()
      }),
    onSuccess: (result) => {
      setPrepared({
        patient: result.snapshot.patientName,
        act: result.actName,
        category: result.actCategory,
        date: result.sessionDate,
        organism: result.organism
      })
    }
  })

  if (!['DENTIST', 'INFORMATICIENNE'].includes(persona.role))
    return (
      <ModuleWorkspacePage
        title="Plans & devis"
        subtitle="Suivi des devis et préparation des feuilles de soins."
        allowedRoles={['DENTIST', 'INFORMATICIENNE']}
      />
    )
  return (
    <main className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <header>
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.02em] text-ink">
          {view === 'estimates' ? 'Suivi des devis' : 'Préparer une feuille de soins'}
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          {view === 'estimates'
            ? 'Sur les 30 derniers jours · suivi des devis présentés et acceptés.'
            : 'Préparez le document de soins pour le patient sélectionné.'}
        </p>
      </header>
      <nav className="flex gap-2">
        <Button
          size="sm"
          variant={view === 'estimates' ? 'primary' : 'secondary'}
          onClick={() => setView('estimates')}
        >
          Suivi des devis
        </Button>
        <Button
          size="sm"
          variant={view === 'care-sheet' ? 'primary' : 'secondary'}
          onClick={() => setView('care-sheet')}
        >
          Feuille de soins
        </Button>
      </nav>
      {view === 'estimates' && (
        <>
          {estimates.isError && (
            <div role="alert" className="text-sm text-red-text">
              <p>{formatFrenchApiError(estimates.error, 'Impossible de charger les devis.')}</p>
              <Button size="sm" variant="secondary" onClick={() => void estimates.refetch()}>
                Réessayer
              </Button>
            </div>
          )}
          {!estimates.isError && !estimates.isLoading && (
            <section className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-[20px] bg-card p-5 shadow-soft">
                <p className="text-sm text-muted">Devis présentés</p>
                <strong className="mt-2 block text-2xl">
                  {estimates.data?.presentedCount ?? 0}
                </strong>
              </div>
              <div className="rounded-[20px] bg-card p-5 shadow-soft">
                <p className="text-sm text-muted">Devis acceptés</p>
                <strong className="mt-2 block text-2xl">
                  {estimates.data?.acceptedCount ?? 0}
                </strong>
              </div>
              <div className="rounded-[20px] bg-card p-5 shadow-soft">
                <p className="text-sm text-muted">Taux d’acceptation</p>
                <strong className="mt-2 block text-2xl text-deep">
                  {estimates.data?.acceptancePercentage ?? 0} %
                </strong>
              </div>
            </section>
          )}
          <section className="rounded-[24px] bg-card p-6 shadow-soft">
            <h2 className="text-[15px] font-bold">Nouveau devis</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="text-sm font-semibold">
                Patient
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setSelectedPatient('')
                  }}
                  placeholder="Nom ou téléphone"
                  className="mt-2 h-11 w-full rounded-xl border border-border px-3 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Catégorie
                <select
                  value={workCategory}
                  onChange={(event) => setWorkCategory(event.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-border bg-card px-3 font-normal"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category.replaceAll('_', ' ')}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {patients.data?.patients.length ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {patients.data.patients.map((patient) => (
                  <button
                    key={patient.id}
                    onClick={() => {
                      setSelectedPatient(patient.id)
                      setSearch(`${patient.surname} ${patient.firstName}`)
                    }}
                    className={`rounded-lg border px-3 py-2 text-sm ${selectedPatient === patient.id ? 'border-deep bg-mint' : 'border-border'}`}
                  >
                    {patient.surname} {patient.firstName}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <label className="text-sm font-semibold">
                Description
                <input
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-border px-3 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Montant convenu en DA
                <input
                  type="number"
                  min="1"
                  value={totalPrice}
                  onChange={(event) => setTotalPrice(event.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-border px-3 font-normal"
                />
              </label>
            </div>
            <Button
              className="mt-4"
              disabled={
                !selectedPatient ||
                !description.trim() ||
                !Number.isInteger(Number(totalPrice)) ||
                Number(totalPrice) < 1 ||
                createEstimateMutation.isPending
              }
              onClick={() => createEstimateMutation.mutate()}
            >
              <Plus className="size-4" />
              Créer en brouillon
            </Button>
            {createEstimateMutation.error && (
              <p role="alert" className="mt-2 text-sm text-red-text">
                {formatFrenchApiError(
                  createEstimateMutation.error,
                  'Impossible de créer le devis.'
                )}
              </p>
            )}
          </section>
          <section className="rounded-[24px] bg-card p-6 shadow-soft">
            <h2 className="text-[15px] font-bold">Devis et versions présentées</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr className="border-b border-border">
                    <th className="pb-3">Patient</th>
                    <th className="pb-3">Devis</th>
                    <th className="pb-3">Montant</th>
                    <th className="pb-3">Statut</th>
                    <th className="pb-3">Version</th>
                    <th className="pb-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {estimates.data?.estimates.map((estimate) => {
                    const next =
                      estimate.status === 'DRAFT'
                        ? 'PRESENTED'
                        : estimate.status === 'PRESENTED'
                          ? 'ACCEPTED'
                          : null
                    return (
                      <tr key={estimate.id} className="border-b border-border">
                        <td className="py-3">{estimate.patientName}</td>
                        <td className="py-3 text-muted">
                          {estimate.currentVersion?.description ?? '—'}
                        </td>
                        <td className="py-3 text-muted">
                          {estimate.currentVersion
                            ? money(estimate.currentVersion.totalPriceDA)
                            : '—'}
                        </td>
                        <td className="py-3">{statusLabels[estimate.status]}</td>
                        <td className="py-3 text-muted">
                          V{estimate.currentVersion?.version ?? 1} · {estimate.versionCount}
                        </td>
                        <td className="py-3">
                          {next && (
                            <button
                              disabled={statusMutation.isPending}
                              onClick={() =>
                                statusMutation.mutate({ id: estimate.id, status: next })
                              }
                              className="font-semibold text-deep"
                            >
                              {next === 'PRESENTED' ? 'Présenter' : 'Accepter'}
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {estimates.isLoading && <p className="py-4 text-sm text-muted">Chargement…</p>}
              {!estimates.isLoading && !estimates.isError && !estimates.data?.estimates.length && (
                <p className="py-4 text-sm text-muted">Aucun devis présenté sur cette période.</p>
              )}
            </div>
          </section>
        </>
      )}
      {view === 'care-sheet' && (
        <section className="max-w-[720px] rounded-[24px] bg-card p-6 shadow-soft">
          <div className="flex items-center gap-2">
            <FileCheck2 className="size-5 text-deep" />
            <h2 className="text-lg font-bold">Détails du document</h2>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="text-sm font-semibold">
              Patient
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setSelectedPatient('')
                }}
                placeholder="Nom ou téléphone"
                className="mt-2 h-11 w-full rounded-xl border border-border px-3 font-normal"
              />
            </label>
            <label className="text-sm font-semibold">
              Acte
              <select
                value={selectedAct?.id ?? ''}
                onChange={(event) => setActId(event.target.value)}
                className="mt-2 h-11 w-full rounded-xl border border-border bg-card px-3 font-normal"
                disabled={!acts.data?.length}
              >
                <option value="">
                  {acts.data?.length ? 'Sélectionner un acte' : 'Aucun acte de référence'}
                </option>
                {acts.data?.map((act) => (
                  <option key={act.id} value={act.id}>
                    {act.name} · {act.category}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold">
              Date de la séance
              <input
                type="date"
                value={sessionDate}
                onChange={(event) => setSessionDate(event.target.value)}
                className="mt-2 h-11 w-full rounded-xl border border-border px-3 font-normal"
              />
            </label>
            <label className="text-sm font-semibold">
              Organisme
              <input
                value={organism}
                onChange={(event) => setOrganism(event.target.value)}
                className="mt-2 h-11 w-full rounded-xl border border-border px-3 font-normal"
              />
            </label>
          </div>
          {patients.data?.patients.length ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {patients.data.patients.map((patient) => (
                <button
                  key={patient.id}
                  onClick={() => {
                    setSelectedPatient(patient.id)
                    setSearch(`${patient.surname} ${patient.firstName}`)
                  }}
                  className={`rounded-lg border px-3 py-2 text-sm ${selectedPatient === patient.id ? 'border-deep bg-mint' : 'border-border'}`}
                >
                  {patient.surname} {patient.firstName}
                </button>
              ))}
            </div>
          ) : null}
          <Button
            className="mt-5"
            disabled={
              !selectedPatient || !selectedAct || !organism.trim() || careSheetMutation.isPending
            }
            onClick={() => careSheetMutation.mutate()}
          >
            Préparer le document
          </Button>
          {careSheetMutation.error && (
            <p role="alert" className="mt-3 text-sm text-red-text">
              {formatFrenchApiError(careSheetMutation.error, 'Impossible de préparer le document.')}
            </p>
          )}
        </section>
      )}
      {prepared && (
        <section
          id="care-sheet-print"
          className="rounded-[24px] border border-border bg-card p-6 shadow-soft"
        >
          <div className="flex justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">
                Cabinet dentaire
              </p>
              <h2 className="mt-2 text-xl font-bold">Feuille de soins</h2>
            </div>
            <Button className="print-hidden" variant="secondary" onClick={() => window.print()}>
              <Printer className="size-4" />
              Imprimer
            </Button>
          </div>
          <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <p>
              Patient
              <br />
              <strong>{prepared.patient}</strong>
            </p>
            <p>
              Acte
              <br />
              <strong>{prepared.act}</strong>
            </p>
            <p>
              Catégorie
              <br />
              <strong>{prepared.category}</strong>
            </p>
            <p>
              Date de la séance
              <br />
              <strong>
                {new Date(`${prepared.date.slice(0, 10)}T12:00:00`).toLocaleDateString('fr-FR')}
              </strong>
            </p>
            <p>
              Organisme
              <br />
              <strong>{prepared.organism}</strong>
            </p>
          </div>
        </section>
      )}
    </main>
  )
}
