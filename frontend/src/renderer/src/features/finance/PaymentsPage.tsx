import { useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Printer, Search, Wallet } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModuleWorkspacePage } from '../operations/ModuleWorkspacePage'
import { useAuth } from '../../hooks/useAuth'
import { formatFrenchApiError } from '../../lib/apiError'
import {
  createPayment,
  getCancellationRequests,
  getFinancialVault,
  getReceivables,
  getReceiptArchive,
  getPatientFinanceProfile,
  getPatientPayments,
  requestPaymentCancellation,
  reviewPaymentCancellation,
  searchFinancePatients
} from '../../api/finance.api'
import { submitCashCount } from '../../api/cashflow.api'

const PRESETS = [1000, 2000, 5000, 10000]
const da = (value: number): string => `${new Intl.NumberFormat('fr-DZ').format(value)} DA`
const moneyLabel = da
const algeriaToday = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(new Date())

export function PaymentsPage(): React.JSX.Element {
  const { persona } = useAuth()
  const [search, setSearch] = useState('')
  const [patientId, setPatientId] = useState('')
  const [planId, setPlanId] = useState('')
  const [amount, setAmount] = useState('5000')
  const [showCashDeclaration, setShowCashDeclaration] = useState(false)
  const [dentistView, setDentistView] = useState<
    'entry' | 'vault' | 'receivables' | 'schedule' | 'archive'
  >('entry')
  const [archiveSearch, setArchiveSearch] = useState('')
  const [cashCount, setCashCount] = useState('')
  const [cashSubmitted, setCashSubmitted] = useState(false)
  const [cancellationPaymentId, setCancellationPaymentId] = useState('')
  const [cancellationReason, setCancellationReason] = useState('')
  const [cancellationSubmittedId, setCancellationSubmittedId] = useState('')
  const [reviewReasons, setReviewReasons] = useState<Record<string, string>>({})
  const [receipt, setReceipt] = useState<{
    number: string
    patientName: string
    amountPaidDA: number
    remainingBalanceDA: number
    paymentDate: string
  } | null>(null)
  const queryClient = useQueryClient()
  const paymentAttempt = useRef<{ signature: string; key: string } | null>(null)
  const patients = useQuery({
    queryKey: ['finance-patients', search],
    queryFn: () => searchFinancePatients(search),
    enabled: search.trim().length > 1
  })
  const profile = useQuery({
    queryKey: ['finance-patient', patientId],
    queryFn: () => getPatientFinanceProfile(patientId),
    enabled: Boolean(patientId)
  })
  const history = useQuery({
    queryKey: ['patient-payments', patientId],
    queryFn: () => getPatientPayments(patientId),
    enabled: Boolean(patientId)
  })
  const cancellationRequests = useQuery({
    queryKey: ['payment-cancellation-requests'],
    queryFn: getCancellationRequests,
    enabled: persona.role === 'DENTIST'
  })
  const vault = useQuery({
    queryKey: ['financial-vault'],
    queryFn: getFinancialVault,
    enabled: persona.role === 'DENTIST' && dentistView === 'vault'
  })
  const receivables = useQuery({
    queryKey: ['receivables'],
    queryFn: getReceivables,
    enabled: persona.role === 'DENTIST' && dentistView === 'receivables'
  })
  const archive = useQuery({
    queryKey: ['receipt-archive', archiveSearch],
    queryFn: () => getReceiptArchive(archiveSearch),
    enabled: persona.role === 'DENTIST' && dentistView === 'archive'
  })
  const activePlans = useMemo(
    () => profile.data?.treatmentPlans.filter((plan) => plan.remainingBalanceDA > 0) ?? [],
    [profile.data]
  )
  const selectedPlan = activePlans.find((plan) => plan.id === planId) ?? activePlans[0]
  const mutation = useMutation({
    mutationFn: (input: { patientId: string; treatmentPlanId: string; amountPaidDA: number }) => {
      const signature = `${input.patientId}:${input.treatmentPlanId}:${input.amountPaidDA}`
      if (paymentAttempt.current?.signature !== signature)
        paymentAttempt.current = { signature, key: crypto.randomUUID() }
      return createPayment(input, paymentAttempt.current.key)
    },
    onSuccess: (result) => {
      paymentAttempt.current = null
      const person = patients.data?.patients.find((item) => item.id === patientId)
      setReceipt({
        number: result.receipt?.number ?? '',
        patientName: String(
          result.receipt?.snapshot?.patientName ??
            (person ? `${person.surname} ${person.firstName}` : '')
        ),
        amountPaidDA: result.payment.amountPaidDA,
        remainingBalanceDA: result.payment.treatmentPlan?.remainingBalanceDA ?? 0,
        paymentDate: result.payment.paymentDate
      })
      void queryClient.invalidateQueries({ queryKey: ['finance-patient', patientId] })
      void queryClient.invalidateQueries({ queryKey: ['patient-payments', patientId] })
      void queryClient.invalidateQueries({ queryKey: ['financial-vault'] })
      void queryClient.invalidateQueries({ queryKey: ['receivables'] })
      void queryClient.invalidateQueries({ queryKey: ['receipt-archive'] })
      void queryClient.invalidateQueries({ queryKey: ['cash-close'] })
    }
  })
  const cancellation = useMutation({
    mutationFn: () => requestPaymentCancellation(cancellationPaymentId, cancellationReason),
    onSuccess: () => {
      setCancellationSubmittedId(cancellationPaymentId)
      setCancellationPaymentId('')
      setCancellationReason('')
      void queryClient.invalidateQueries({ queryKey: ['patient-payments', patientId] })
      void queryClient.invalidateQueries({ queryKey: ['payment-cancellation-requests'] })
    }
  })
  const review = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'APPROVED' | 'REJECTED' }) =>
      reviewPaymentCancellation(id, status, reviewReasons[id] ?? ''),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['payment-cancellation-requests'] })
      void queryClient.invalidateQueries({ queryKey: ['finance-patient', patientId] })
      void queryClient.invalidateQueries({ queryKey: ['patient-payments', patientId] })
      void queryClient.invalidateQueries({ queryKey: ['financial-vault'] })
      void queryClient.invalidateQueries({ queryKey: ['receivables'] })
      void queryClient.invalidateQueries({ queryKey: ['receipt-archive'] })
      void queryClient.invalidateQueries({ queryKey: ['cash-close'] })
    }
  })
  const cashDeclaration = useMutation({
    mutationFn: () => submitCashCount(algeriaToday(), Number(cashCount)),
    onSuccess: () => setCashSubmitted(true)
  })
  const numericAmount = Number(amount)
  const canSubmit = Boolean(
    patientId &&
    selectedPlan &&
    Number.isInteger(numericAmount) &&
    numericAmount > 0 &&
    numericAmount <= selectedPlan.remainingBalanceDA &&
    !mutation.isPending
  )

  if (!['DENTIST', 'RECEPTIONIST'].includes(persona.role)) {
    return (
      <ModuleWorkspacePage
        title="Paiements"
        subtitle="Encaissement rapide et reçus de versement."
        allowedRoles={['DENTIST', 'RECEPTIONIST']}
      />
    )
  }

  if (persona.role === 'RECEPTIONIST' && showCashDeclaration) {
    return (
      <main className="mx-auto flex max-w-[1128px] flex-col gap-6">
        <header>
          <h1 className="text-[32px] font-bold leading-10 tracking-[-0.02em] text-ink">
            Clôture de caisse
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            Déclarez le montant compté. Le rapprochement est réservé au Dentiste.
          </p>
        </header>
        <section className="flex min-h-[214px] max-w-[484px] flex-col gap-6 rounded-[24px] bg-card p-6 shadow-soft">
          <label className="grid grid-cols-[128px_minmax(0,1fr)] items-center gap-2 text-sm text-muted">
            Montant compté
            <input
              autoFocus
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={cashCount}
              onChange={(event) => {
                setCashCount(event.target.value)
                setCashSubmitted(false)
              }}
              placeholder="Saisir le montant en DA"
              className="h-[42px] rounded-lg bg-app px-3 font-semibold text-ink outline-none"
            />
          </label>
          {cashSubmitted && (
            <p role="status" className="text-sm font-medium text-deep">
              Déclaration transmise au Dentiste.
            </p>
          )}
          {cashDeclaration.error && (
            <p role="alert" className="text-sm text-red-text">
              {formatFrenchApiError(
                cashDeclaration.error,
                'Impossible de transmettre la déclaration.'
              )}
            </p>
          )}
          <Button
            className="w-fit"
            disabled={
              !cashCount ||
              !Number.isInteger(Number(cashCount)) ||
              Number(cashCount) < 0 ||
              cashDeclaration.isPending
            }
            onClick={() => cashDeclaration.mutate()}
          >
            Transmettre au Dentiste
          </Button>
        </section>
        <Button variant="ghost" className="w-fit" onClick={() => setShowCashDeclaration(false)}>
          Retour aux paiements
        </Button>
      </main>
    )
  }

  if (persona.role === 'DENTIST' && dentistView !== 'entry') {
    const values = vault.data?.monthly ?? []
    const minValue = Math.min(0, ...values.map((item) => item.totalDA))
    const maxValue = Math.max(0, ...values.map((item) => item.totalDA))
    const span = Math.max(maxValue - minValue, 1)
    const points = values
      .map((item, index) => `${18 + index * 54},${150 - ((item.totalDA - minValue) / span) * 125}`)
      .join(' ')
    const patientName = patients.data?.patients.find((patient) => patient.id === patientId)
    return (
      <main className="mx-auto flex max-w-[1128px] flex-col gap-6">
        <header>
          <h1 className="text-[32px] font-bold leading-10 tracking-[-0.02em] text-ink">
            {dentistView === 'vault'
              ? 'Coffre financier'
              : dentistView === 'receivables'
                ? 'Soldes à recouvrer'
                : dentistView === 'archive'
                  ? 'Archives des reçus et factures'
                  : `Échéancier${patientName ? ` de ${patientName.firstName} ${patientName.surname}` : ''}`}
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            {dentistView === 'vault'
              ? 'Encaissements et historique · Accès Dentiste uniquement'
              : dentistView === 'archive'
                ? 'Consultez et réimprimez sans modifier l’historique.'
                : dentistView === 'receivables'
                  ? `${moneyLabel(receivables.data?.totalDA ?? 0)} à recouvrer · ${receivables.data?.planCount ?? 0} plans de traitement`
                  : `${selectedPlan?.workCategory.replaceAll('_', ' ') ?? 'Sélectionnez un patient et un plan'} · Plan indicatif pour ce patient uniquement`}
          </p>
        </header>
        <nav className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setDentistView('entry')}>
            Encaissement rapide
          </Button>
          <Button
            size="sm"
            variant={dentistView === 'vault' ? 'primary' : 'secondary'}
            onClick={() => setDentistView('vault')}
          >
            Coffre financier
          </Button>
          <Button
            size="sm"
            variant={dentistView === 'receivables' ? 'primary' : 'secondary'}
            onClick={() => setDentistView('receivables')}
          >
            Soldes à recouvrer
          </Button>
          <Button
            size="sm"
            variant={dentistView === 'schedule' ? 'primary' : 'secondary'}
            onClick={() => setDentistView('schedule')}
          >
            Échéancier patient
          </Button>
          <Button
            size="sm"
            variant={dentistView === 'archive' ? 'primary' : 'secondary'}
            onClick={() => setDentistView('archive')}
          >
            Archives
          </Button>
        </nav>
        {dentistView === 'archive' && (
          <section className="rounded-[24px] bg-card p-6 shadow-soft">
            <label className="flex max-w-[390px] items-center gap-2 rounded-xl bg-app px-3">
              <Search className="size-4 text-muted" />
              <input
                value={archiveSearch}
                onChange={(event) => setArchiveSearch(event.target.value)}
                placeholder="Rechercher un reçu, une date ou un patient…"
                className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </label>
            <h2 className="mt-5 text-[15px] font-bold">Documents récents</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr className="border-b border-border">
                    <th className="pb-3">Référence</th>
                    <th className="pb-3">Patient</th>
                    <th className="pb-3">Date</th>
                    <th className="pb-3">Montant</th>
                    <th className="pb-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {archive.data?.map((row) => (
                    <tr key={row.id} className="border-b border-border">
                      <td className="py-3 font-semibold">{row.number}</td>
                      <td className="py-3 text-muted">
                        {row.payment.patient.surname} {row.payment.patient.firstName}
                      </td>
                      <td className="py-3 text-muted">
                        {new Date(row.payment.paymentDate).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="py-3 text-muted">{moneyLabel(row.payment.amountPaidDA)}</td>
                      <td className="py-3">
                        <button
                          onClick={() => {
                            setReceipt({
                              number: row.number,
                              patientName: row.snapshot.patientName,
                              amountPaidDA: row.snapshot.amountPaidDA,
                              remainingBalanceDA: row.snapshot.remainingBalanceDA,
                              paymentDate: row.snapshot.paymentDate
                            })
                            window.requestAnimationFrame(() =>
                              window.requestAnimationFrame(() => window.print())
                            )
                          }}
                          className="font-semibold text-deep"
                        >
                          Réimprimer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {archive.isError ? (
                <div role="alert" className="py-4 text-sm text-red-text">
                  <p>{formatFrenchApiError(archive.error, 'Impossible de charger les reçus.')}</p>
                  <Button size="sm" variant="secondary" onClick={() => void archive.refetch()}>
                    Réessayer
                  </Button>
                </div>
              ) : archive.isLoading ? (
                <p className="py-4 text-sm text-muted">Chargement…</p>
              ) : (
                !archive.data?.length && (
                  <p className="py-4 text-sm text-muted">Aucun document trouvé.</p>
                )
              )}
            </div>
          </section>
        )}
        {receipt && dentistView === 'archive' && (
          <section id="receipt-print" className="rounded-[24px] bg-card p-6 shadow-soft">
            <div className="hidden print:block">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">
                Cabinet dentaire
              </p>
              <h1 className="mt-4 text-2xl font-bold">Reçu de versement</h1>
              <p className="mt-2 text-sm">N° {receipt.number}</p>
              <div className="mt-8 grid gap-5 text-sm">
                <p>
                  Patient : <strong>{receipt.patientName}</strong>
                </p>
                <p>
                  Date : <strong>{new Date(receipt.paymentDate).toLocaleString('fr-FR')}</strong>
                </p>
                <p>
                  Montant reçu : <strong>{moneyLabel(receipt.amountPaidDA)}</strong>
                </p>
                <p>
                  Mode de paiement : <strong>Espèces</strong>
                </p>
                <p>
                  Nouveau solde : <strong>{moneyLabel(receipt.remainingBalanceDA)}</strong>
                </p>
              </div>
              <div className="mt-12 border-t border-border pt-4 text-sm text-muted">
                Signature et cachet du cabinet
              </div>
            </div>
          </section>
        )}
        {dentistView === 'vault' && (
          <section className="grid gap-5 lg:grid-cols-[264px_minmax(0,1fr)]">
            <div className="rounded-[24px] bg-card p-6 shadow-soft">
              {vault.isError ? (
                <div role="alert" className="text-sm text-red-text">
                  <p>
                    {formatFrenchApiError(
                      vault.error,
                      'Impossible de charger les données du coffre.'
                    )}
                  </p>
                  <Button size="sm" variant="secondary" onClick={() => void vault.refetch()}>
                    Réessayer
                  </Button>
                </div>
              ) : (
                <>
                  <p className="text-[15px] font-bold">Encaissé aujourd’hui</p>
                  <strong className="mt-4 block text-[30px]">
                    {moneyLabel(vault.data?.today.collectedDA ?? 0)}
                  </strong>
                  <p className="mt-2 text-sm text-muted">
                    {vault.data?.today.paymentCount ?? 0} versements enregistrés
                  </p>
                  <p className="mt-5 text-xs text-muted">Soldes à recouvrer</p>
                  <strong className="mt-1 block text-lg">
                    {moneyLabel(vault.data?.unpaid.totalDA ?? 0)}
                  </strong>
                </>
              )}
            </div>
            <div className="rounded-[24px] bg-card p-6 shadow-soft">
              {vault.isError ? null : (
                <>
                  <p className="text-[15px] font-bold">Encaissements par mois</p>
                  <p className="mt-1 text-xs text-muted">Année en cours · en dinars algériens</p>
                  <svg
                    role="img"
                    aria-label="Tendance mensuelle des encaissements"
                    viewBox="0 0 650 180"
                    className="mt-4 h-48 w-full"
                  >
                    <path d="M18 25H632M18 67H632M18 109H632M18 151H632" stroke="#eaf1f1" />
                    <polygon
                      points={`18,150 ${points} ${18 + Math.max(values.length - 1, 0) * 54},150`}
                      fill="#ccfbf1"
                    />
                    <polyline
                      points={points}
                      fill="none"
                      stroke="#0d9488"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                    {values.map((item, index) => (
                      <text
                        key={item.month}
                        x={18 + index * 54}
                        y="173"
                        fontSize="10"
                        fill="#5b6b73"
                      >
                        {new Date(2000, item.month - 1).toLocaleDateString('fr-FR', {
                          month: 'short'
                        })}
                      </text>
                    ))}
                  </svg>
                </>
              )}
            </div>
          </section>
        )}
        {dentistView === 'receivables' && receivables.isError && (
          <div role="alert" className="text-sm text-red-text">
            <p>
              {formatFrenchApiError(
                receivables.error,
                'Impossible de charger les soldes à recouvrer.'
              )}
            </p>
            <Button size="sm" variant="secondary" onClick={() => void receivables.refetch()}>
              Réessayer
            </Button>
          </div>
        )}
        {dentistView === 'receivables' && !receivables.isError && (
          <section className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.9fr)]">
            <div className="rounded-[24px] bg-card p-6 shadow-soft">
              <h2 className="font-bold">Ancienneté des soldes</h2>
              <p className="mt-1 text-xs text-muted">Échéance calculée depuis le début du plan</p>
              <div className="mt-5 flex flex-col gap-6">
                {receivables.data?.bands.map((band) => (
                  <div
                    key={band.key}
                    className="grid grid-cols-[92px_1fr_auto] items-center gap-3 text-xs"
                  >
                    <span className="text-muted">{band.key}</span>
                    <div className="h-[18px] overflow-hidden rounded-full bg-tint">
                      <div
                        className="h-full rounded-full bg-teal"
                        style={{
                          width: `${receivables.data.totalDA ? (band.totalDA / receivables.data.totalDA) * 100 : 0}%`
                        }}
                      />
                    </div>
                    <strong className="text-deep">{moneyLabel(band.totalDA)}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-[24px] bg-card p-6 shadow-soft">
              <h2 className="font-bold">Dossiers prioritaires</h2>
              <div className="mt-4 grid grid-cols-[1fr_auto] border-b border-border pb-3 text-xs text-muted">
                <span>Patient</span>
                <span>Reste dû</span>
              </div>
              {receivables.data?.rows.slice(0, 6).map((row) => (
                <div
                  key={row.id}
                  className="grid grid-cols-[1fr_auto] border-b border-border py-3 text-sm"
                >
                  <span>{row.patientName}</span>
                  <span>{moneyLabel(row.remainingBalanceDA)}</span>
                </div>
              ))}
            </div>
          </section>
        )}
        {dentistView === 'schedule' && (
          <section className="rounded-[24px] bg-card p-6 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-bold">Échéancier indicatif</h2>
              <label className="text-sm">
                Patient
                <select
                  value={patientId}
                  onChange={(event) => {
                    setPatientId(event.target.value)
                    setPlanId('')
                  }}
                  className="ml-2 rounded-lg border border-border bg-card px-2 py-2"
                >
                  <option value="">Choisir un patient</option>
                  {patients.data?.patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.surname} {patient.firstName}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {!patientId && (
              <p className="mt-4 text-sm text-muted">
                Recherchez un patient dans Encaissement rapide pour charger ses plans, puis revenez
                à cet échéancier.
              </p>
            )}
            {patientId && selectedPlan && (
              <div className="mt-4 grid grid-cols-3 border-b border-border pb-3 text-xs text-muted">
                <span>Étape</span>
                <span>Montant</span>
                <span>Situation</span>
              </div>
            )}
            {patientId && selectedPlan && (
              <>
                <div className="grid grid-cols-3 border-b border-border py-4 text-sm">
                  <span>Versements enregistrés</span>
                  <span>{moneyLabel(selectedPlan.totalPaidDA)}</span>
                  <span className="text-muted">Versé</span>
                </div>
                <div className="grid grid-cols-3 border-b border-border py-4 text-sm">
                  <span>Solde à régler</span>
                  <span>{moneyLabel(selectedPlan.remainingBalanceDA)}</span>
                  <span className="text-muted">Date à convenir</span>
                </div>
              </>
            )}
          </section>
        )}
        <Button className="w-fit" variant="ghost" onClick={() => setDentistView('entry')}>
          Retour à l’encaissement rapide
        </Button>
      </main>
    )
  }

  return (
    <main className="mx-auto flex max-w-[1128px] flex-col gap-6">
      {persona.role === 'RECEPTIONIST' && (
        <Button variant="secondary" className="w-fit" onClick={() => setShowCashDeclaration(true)}>
          Clôture de caisse · Déclarer le comptage
        </Button>
      )}
      {persona.role === 'DENTIST' && (
        <nav className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary" onClick={() => setDentistView('entry')}>
            Encaissement rapide
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setDentistView('vault')}>
            Coffre financier
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setDentistView('receivables')}>
            Soldes à recouvrer
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setDentistView('schedule')}>
            Échéancier patient
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setDentistView('archive')}>
            Archives
          </Button>
        </nav>
      )}
      <header>
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.02em] text-ink">
          Encaissement rapide
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          {patientId
            ? `${search} · Dossier patient${selectedPlan ? ` · ${selectedPlan.workCategory.replaceAll('_', ' ')}` : ''}`
            : 'Sélectionnez un patient pour enregistrer un versement.'}
        </p>
      </header>
      <section className="grid gap-6 lg:grid-cols-[minmax(0,608px)_minmax(0,496px)]">
        <div className="flex flex-col gap-5 rounded-[24px] bg-card p-6 shadow-soft lg:min-h-[510px]">
          <label className="text-sm font-semibold text-ink">
            Patient
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-border px-3">
              <Search className="size-4 text-muted" />
              <input
                aria-label="Rechercher un patient"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPatientId('')
                  setPlanId('')
                }}
                placeholder="Nom, prénom ou téléphone"
                className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </div>
          </label>
          {patients.data?.patients.length ? (
            <div className="flex flex-wrap gap-2">
              {patients.data.patients.map((patient) => (
                <button
                  key={patient.id}
                  onClick={() => {
                    setPatientId(patient.id)
                    setSearch(`${patient.surname} ${patient.firstName}`)
                    setReceipt(null)
                  }}
                  className={`rounded-xl border px-3 py-2 text-left text-sm ${patientId === patient.id ? 'border-deep bg-mint' : 'border-border'}`}
                >
                  {patient.surname} {patient.firstName}
                  <span className="ml-2 text-muted">{patient.telephone}</span>
                </button>
              ))}
            </div>
          ) : null}
          <label className="text-sm font-semibold text-ink">
            Plan de traitement
            <select
              value={selectedPlan?.id ?? ''}
              onChange={(event) => setPlanId(event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-border bg-card px-3 text-sm"
              disabled={!activePlans.length}
            >
              <option value="">{profile.isLoading ? 'Chargement…' : 'Sélectionner un plan'}</option>
              {activePlans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.workCategory.replaceAll('_', ' ')} · Solde {da(plan.remainingBalanceDA)}
                </option>
              ))}
            </select>
          </label>
          {selectedPlan && (
            <div className="flex items-center justify-between rounded-2xl bg-app p-4">
              <span className="text-sm text-muted">Solde restant</span>
              <strong className="text-xl text-ink">{da(selectedPlan.remainingBalanceDA)}</strong>
            </div>
          )}
          <div>
            <label htmlFor="amount" className="text-sm font-semibold text-ink">
              Montant reçu
            </label>
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-border px-3">
              <input
                id="amount"
                inputMode="numeric"
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="h-12 min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none"
              />
              <span className="text-sm text-muted">DA</span>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className={`rounded-xl border px-2 py-2.5 text-sm font-semibold ${numericAmount === preset ? 'border-deep bg-mint text-deep' : 'border-border text-ink'}`}
                >
                  V{preset / 1000} · {new Intl.NumberFormat('fr-DZ').format(preset)}
                </button>
              ))}
            </div>
          </div>
          {selectedPlan && numericAmount > selectedPlan.remainingBalanceDA && (
            <p role="alert" className="text-sm font-medium text-red-text">
              Le montant dépasse le solde restant.
            </p>
          )}
          {mutation.error && (
            <p role="alert" className="text-sm font-medium text-red-text">
              {formatFrenchApiError(mutation.error, 'Impossible d’enregistrer le versement.')}
            </p>
          )}
          <div className="flex items-center justify-between rounded-2xl border border-border p-4">
            <span className="text-sm text-muted">Mode de paiement</span>
            <span className="rounded-full bg-mint px-3 py-1.5 text-sm font-semibold text-deep">
              Espèces
            </span>
          </div>
          <Button
            disabled={!canSubmit}
            onClick={() =>
              selectedPlan &&
              mutation.mutate({
                patientId,
                treatmentPlanId: selectedPlan.id,
                amountPaidDA: numericAmount
              })
            }
          >
            <Wallet className="size-4" />
            Enregistrer le versement
          </Button>
        </div>
        <aside className="flex flex-col gap-4 rounded-[24px] bg-card p-6 shadow-soft lg:min-h-[446px]">
          <h2 className="text-xl font-bold text-ink">
            Historique{patientId ? ` de ${search}` : ''}
          </h2>
          {history.data?.summary && (
            <div className="grid grid-cols-3 gap-3 border-b border-border pb-4 text-sm">
              <div>
                <p className="text-xs text-muted">Convenus</p>
                <strong>{da(history.data.summary.totalAgreedDA)}</strong>
              </div>
              <div>
                <p className="text-xs text-muted">Versés</p>
                <strong>{da(history.data.summary.totalPaidDA)}</strong>
              </div>
              <div>
                <p className="text-xs text-muted">Restants</p>
                <strong className="text-deep">{da(history.data.summary.totalRemainingDA)}</strong>
              </div>
            </div>
          )}
          {history.isLoading && <p className="text-sm text-muted">Chargement…</p>}
          {history.data?.payments.map((payment) => (
            <div key={payment.id} className="border-b border-border pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {new Date(payment.paymentDate).toLocaleDateString('fr-FR')}
                  </p>
                  <p className="text-xs text-muted">Espèces</p>
                </div>
                <strong
                  className={`text-sm ${payment.amountPaidDA < 0 ? 'text-red-text' : 'text-ink'}`}
                >
                  {da(payment.amountPaidDA)}
                </strong>
              </div>
              {persona.role === 'RECEPTIONIST' &&
                payment.amountPaidDA > 0 &&
                !payment.reversal &&
                !payment.cancellationRequests?.some(
                  (item) => item.status === 'PENDING' || item.status === 'APPROVED'
                ) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCancellationPaymentId(payment.id)
                      setCancellationReason('')
                      setCancellationSubmittedId('')
                    }}
                    className="mt-2 text-xs font-semibold text-deep"
                  >
                    Demander une annulation
                  </button>
                )}
              {payment.reversal && (
                <p className="mt-1 text-xs font-medium text-muted">Contre-versement enregistré</p>
              )}
              {!payment.reversal &&
                (cancellationSubmittedId === payment.id ||
                  payment.cancellationRequests?.some((item) => item.status === 'PENDING')) && (
                  <p role="status" className="mt-1 text-xs font-medium text-deep">
                    Demande transmise au Dentiste · en attente de validation
                  </p>
                )}
              {cancellationPaymentId === payment.id && (
                <div className="mt-2 flex flex-col gap-2">
                  <textarea
                    aria-label="Motif obligatoire"
                    value={cancellationReason}
                    onChange={(event) => setCancellationReason(event.target.value)}
                    placeholder="Motif obligatoire"
                    className="min-h-20 rounded-xl border border-border p-3 text-sm"
                  />
                  <Button
                    size="sm"
                    disabled={!cancellationReason.trim() || cancellation.isPending}
                    onClick={() => cancellation.mutate()}
                  >
                    Envoyer au Dentiste
                  </Button>
                  {cancellation.error && (
                    <p role="alert" className="text-xs text-red-text">
                      {formatFrenchApiError(cancellation.error, 'Impossible d’envoyer la demande.')}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
          {history.isError && (
            <div role="alert" className="text-sm text-red-text">
              <p>{formatFrenchApiError(history.error, 'Impossible de charger l’historique.')}</p>
              <Button size="sm" variant="secondary" onClick={() => void history.refetch()}>
                Réessayer
              </Button>
            </div>
          )}
          {!history.isLoading && !history.isError && !history.data?.payments.length && (
            <p className="text-sm text-muted">Aucun versement enregistré pour ce patient.</p>
          )}
          {persona.role === 'DENTIST' && (
            <div className="mt-2 border-t border-border pt-4">
              <h3 className="font-bold text-ink">Demandes d’annulation</h3>
              {review.error && (
                <p role="alert" className="mt-2 text-xs text-red-text">
                  {formatFrenchApiError(review.error, 'Impossible de traiter cette demande.')}
                </p>
              )}
              {cancellationRequests.data?.length ? (
                cancellationRequests.data.map((request) => (
                  <div key={request.id} className="mt-3 rounded-xl bg-app p-3">
                    <div className="flex justify-between gap-3 text-sm">
                      <strong>
                        {request.payment.patient.surname} {request.payment.patient.firstName}
                      </strong>
                      <strong>{da(request.payment.amountPaidDA)}</strong>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {request.requestedBy.fullName} ·{' '}
                      {new Date(request.createdAt).toLocaleDateString('fr-FR')}
                    </p>
                    <p className="mt-2 text-sm">{request.reason}</p>
                    <textarea
                      aria-label={`Motif de décision ${request.id}`}
                      value={reviewReasons[request.id] ?? ''}
                      onChange={(event) =>
                        setReviewReasons((current) => ({
                          ...current,
                          [request.id]: event.target.value
                        }))
                      }
                      placeholder="Motif de décision obligatoire"
                      className="mt-2 min-h-16 w-full rounded-lg border border-border p-2 text-sm"
                    />
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="sm"
                        disabled={!(reviewReasons[request.id] ?? '').trim() || review.isPending}
                        onClick={() => review.mutate({ id: request.id, status: 'APPROVED' })}
                      >
                        Enregistrer le contre-versement
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!(reviewReasons[request.id] ?? '').trim() || review.isPending}
                        onClick={() => review.mutate({ id: request.id, status: 'REJECTED' })}
                      >
                        Refuser
                      </Button>
                    </div>
                  </div>
                ))
              ) : cancellationRequests.isError ? (
                <div role="alert" className="mt-2 text-sm text-red-text">
                  <p>
                    {formatFrenchApiError(
                      cancellationRequests.error,
                      'Impossible de charger les demandes.'
                    )}
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void cancellationRequests.refetch()}
                  >
                    Réessayer
                  </Button>
                </div>
              ) : cancellationRequests.isLoading ? (
                <p className="mt-2 text-sm text-muted">Chargement…</p>
              ) : (
                <p className="mt-2 text-sm text-muted">Aucune demande en attente.</p>
              )}
            </div>
          )}
        </aside>
      </section>
      {receipt && (
        <section
          id="receipt-print"
          className="rounded-[24px] border border-teal-200 bg-card p-6 shadow-soft"
        >
          <div className="print-hidden flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-deep">
                <CheckCircle2 className="size-5" />
                <span className="text-sm font-semibold">Versement enregistré</span>
              </div>
              <h2 className="mt-2 text-xl font-bold text-ink">Reçu {receipt.number}</h2>
            </div>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="size-4" />
              Imprimer le reçu
            </Button>
          </div>
          <div className="hidden print:block">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">
              Cabinet dentaire
            </p>
            <h1 className="mt-4 text-2xl font-bold">Reçu de versement</h1>
            <p className="mt-2 text-sm">N° {receipt.number}</p>
            <div className="mt-8 grid gap-5 text-sm">
              <p>
                Patient : <strong>{receipt.patientName}</strong>
              </p>
              <p>
                Date : <strong>{new Date(receipt.paymentDate).toLocaleString('fr-FR')}</strong>
              </p>
              <p>
                Montant reçu : <strong>{da(receipt.amountPaidDA)}</strong>
              </p>
              <p>
                Mode de paiement : <strong>Espèces</strong>
              </p>
              <p>
                Nouveau solde : <strong>{da(receipt.remainingBalanceDA)}</strong>
              </p>
            </div>
            <div className="mt-12 border-t border-border pt-4 text-sm text-muted">
              Signature et cachet du cabinet
            </div>
          </div>
          <div className="print-hidden mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <p>
              <span className="text-muted">Patient</span>
              <br />
              <strong>{receipt.patientName}</strong>
            </p>
            <p>
              <span className="text-muted">Montant reçu</span>
              <br />
              <strong>{da(receipt.amountPaidDA)}</strong>
            </p>
            <p>
              <span className="text-muted">Mode</span>
              <br />
              <strong>Espèces</strong>
            </p>
            <p>
              <span className="text-muted">Nouveau solde</span>
              <br />
              <strong>{da(receipt.remainingBalanceDA)}</strong>
            </p>
          </div>
        </section>
      )}
    </main>
  )
}
