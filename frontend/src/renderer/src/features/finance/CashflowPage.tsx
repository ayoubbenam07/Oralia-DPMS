import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Wallet } from 'lucide-react'
import {
  addExpense,
  closeCash,
  expenseCategoryLabels,
  getCashClose,
  getClinicActs,
  getExpenses,
  getProfitability,
  type ExpenseRow
} from '../../api/cashflow.api'
import { Button } from '../../components/Button'
import { useAuth } from '../../hooks/useAuth'
import { formatFrenchApiError } from '../../lib/apiError'
import { ModuleWorkspacePage } from '../operations/ModuleWorkspacePage'

const today = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(new Date())
const money = (amount: number): string => `${new Intl.NumberFormat('fr-DZ').format(amount)} DA`
const categoryOrder: ExpenseRow['category'][] = [
  'LABORATOIRE',
  'SALAIRES',
  'FOURNITURES',
  'AUTRES_POSTES'
]

export function CashflowPage(): React.JSX.Element {
  const { persona } = useAuth()
  const [view, setView] = useState<'close' | 'expenses' | 'profitability' | 'acts'>('close')
  const [expenseFormOpen, setExpenseFormOpen] = useState(false)
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<ExpenseRow['category']>('LABORATOIRE')
  const [occurrenceDate, setOccurrenceDate] = useState(today())
  const [month, setMonth] = useState(today().slice(0, 7))
  const [sessionDate, setSessionDate] = useState(today())
  const queryClient = useQueryClient()
  const cashClose = useQuery({
    queryKey: ['cash-close', sessionDate],
    queryFn: () => getCashClose(sessionDate),
    enabled: persona.role === 'DENTIST' && view === 'close'
  })
  const expenses = useQuery({
    queryKey: ['expenses', month],
    queryFn: () => getExpenses(month),
    enabled: persona.role === 'DENTIST' && view === 'expenses'
  })
  const profitability = useQuery({
    queryKey: ['profitability', month],
    queryFn: () => getProfitability(month),
    enabled: persona.role === 'DENTIST' && view === 'profitability'
  })
  const clinicActs = useQuery({
    queryKey: ['clinic-acts'],
    queryFn: getClinicActs,
    enabled: persona.role === 'DENTIST' && view === 'acts'
  })
  const closeMutation = useMutation({
    mutationFn: () => closeCash(sessionDate),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['cash-close', sessionDate] })
  })
  const addMutation = useMutation({
    mutationFn: () =>
      addExpense({
        description: description.trim(),
        amountDA: Number(amount),
        category,
        occurrenceDate
      }),
    onSuccess: () => {
      setExpenseFormOpen(false)
      setDescription('')
      setAmount('')
      void queryClient.invalidateQueries({ queryKey: ['expenses', month] })
      void queryClient.invalidateQueries({ queryKey: ['expenses', occurrenceDate.slice(0, 7)] })
      void queryClient.invalidateQueries({ queryKey: ['profitability'] })
      void queryClient.invalidateQueries({ queryKey: ['cash-close', occurrenceDate] })
    }
  })

  if (persona.role !== 'DENTIST')
    return (
      <ModuleWorkspacePage
        title="Caisse & dépenses"
        subtitle="Clôture de caisse et dépenses du cabinet."
        allowedRoles={['DENTIST']}
      />
    )

  return (
    <main className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-10 tracking-[-0.02em] text-ink">
            {
              {
                close: 'Clôture de caisse',
                expenses: 'Dépenses du cabinet',
                profitability: 'Résultat et rentabilité',
                acts: 'Catalogue des actes'
              }[view]
            }
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            {view === 'close'
              ? `${new Date(`${sessionDate}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Espèces uniquement`
              : view === 'expenses'
                ? `${month} · ${expenses.isError ? 'données indisponibles' : `${money(expenses.data?.totalDA ?? 0)} enregistrés`}`
                : view === 'profitability'
                  ? `${new Date(`${month}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })} · Recettes moins dépenses`
                  : 'Tarifs de référence du cabinet · DA'}
          </p>
        </div>
        {view === 'expenses' && (
          <Button onClick={() => setExpenseFormOpen(true)}>
            <Plus className="size-4" />
            Ajouter une dépense
          </Button>
        )}
      </header>
      <nav className="flex gap-2">
        <Button
          variant={view === 'close' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setView('close')}
        >
          Clôture de caisse
        </Button>
        <Button
          variant={view === 'expenses' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setView('expenses')}
        >
          Dépenses
        </Button>
        <Button
          variant={view === 'profitability' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setView('profitability')}
        >
          Résultat
        </Button>
        <Button
          variant={view === 'acts' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setView('acts')}
        >
          Catalogue des actes
        </Button>
      </nav>
      {view === 'close' && (
        <section className="flex max-w-[484px] flex-col gap-6 rounded-[24px] bg-card p-6 shadow-soft">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[15px] font-bold text-ink">
              Déclaration du {new Date(`${sessionDate}T12:00:00`).toLocaleDateString('fr-FR')}
            </h2>
            <input
              aria-label="Date de caisse"
              type="date"
              value={sessionDate}
              onChange={(event) => setSessionDate(event.target.value)}
              className="rounded-lg border border-border px-2 py-1.5 text-sm"
            />
          </div>
          {cashClose.isLoading ? (
            <p className="text-sm text-muted">Calcul du rapprochement…</p>
          ) : cashClose.isError ? (
            <div role="alert" className="text-sm text-red-text">
              <p>
                {formatFrenchApiError(cashClose.error, 'Impossible de charger le rapprochement.')}
              </p>
              <Button size="sm" variant="secondary" onClick={() => void cashClose.refetch()}>
                Réessayer
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {[
                ['Attendu', cashClose.data?.expectedAmountDA],
                ['Compté', cashClose.data?.countedAmountDA],
                ['Écart', cashClose.data?.varianceDA]
              ].map(([label, value]) => (
                <div
                  key={String(label)}
                  className="grid grid-cols-[128px_minmax(0,1fr)] items-center gap-2 text-sm text-muted"
                >
                  <span>{label}</span>
                  <div className="flex h-[42px] items-center rounded-lg bg-app px-3 font-semibold text-ink">
                    {typeof value === 'number' ? money(value) : 'En attente de la déclaration'}
                  </div>
                </div>
              ))}
            </div>
          )}
          {cashClose.data?.status === 'CLOSED' ? (
            <p className="text-sm font-semibold text-deep">Caisse clôturée</p>
          ) : (
            <Button
              className="w-fit"
              disabled={cashClose.data?.countedAmountDA == null || closeMutation.isPending}
              onClick={() => closeMutation.mutate()}
            >
              <Wallet className="size-4" />
              Clôturer la caisse
            </Button>
          )}
          {closeMutation.error && (
            <p role="alert" className="text-sm text-red-text">
              {formatFrenchApiError(closeMutation.error, 'Impossible de clôturer la caisse.')}
            </p>
          )}
        </section>
      )}
      {view === 'expenses' && (
        <>
          <label className="flex items-center gap-3 text-sm font-semibold text-ink">
            Période
            <input
              type="month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              className="rounded-xl border border-border bg-card px-3 py-2 font-normal"
            />
          </label>
          {expenseFormOpen && (
            <section className="grid gap-4 rounded-[24px] bg-card p-6 shadow-soft md:grid-cols-2">
              <h2 className="text-lg font-bold text-ink md:col-span-2">Nouvelle dépense</h2>
              <label className="text-sm font-semibold">
                Objet
                <input
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-border px-3 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Montant en DA
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-border px-3 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Catégorie
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value as ExpenseRow['category'])}
                  className="mt-2 h-11 w-full rounded-xl border border-border bg-card px-3 font-normal"
                >
                  {categoryOrder.map((item) => (
                    <option key={item} value={item}>
                      {expenseCategoryLabels[item]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold">
                Date
                <input
                  type="date"
                  value={occurrenceDate}
                  onChange={(event) => setOccurrenceDate(event.target.value)}
                  className="mt-2 h-11 w-full rounded-xl border border-border px-3 font-normal"
                />
              </label>
              <div className="flex gap-2 md:col-span-2">
                <Button
                  disabled={
                    !description.trim() ||
                    !Number.isInteger(Number(amount)) ||
                    Number(amount) < 1 ||
                    addMutation.isPending
                  }
                  onClick={() => addMutation.mutate()}
                >
                  Enregistrer la dépense
                </Button>
                <Button variant="secondary" onClick={() => setExpenseFormOpen(false)}>
                  Annuler
                </Button>
              </div>
              {addMutation.error && (
                <p role="alert" className="text-sm text-red-text md:col-span-2">
                  {formatFrenchApiError(
                    addMutation.error,
                    'Impossible d’enregistrer cette dépense.'
                  )}
                </p>
              )}
            </section>
          )}
          <section className="rounded-[24px] bg-card p-6 shadow-soft">
            <h2 className="text-[15px] font-bold text-ink">
              Dépenses de{' '}
              {new Date(`${month}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'long' })} par
              catégorie
            </h2>
            <div className="mt-5 flex h-11 overflow-hidden rounded-lg">
              {categoryOrder.map((key) => {
                const value =
                  expenses.data?.categories.find((item) => item.category === key)?.totalDA ?? 0
                return (
                  <div
                    key={key}
                    style={{
                      width: `${expenses.data?.totalDA ? (value / expenses.data.totalDA) * 100 : 25}%`
                    }}
                    className="min-w-0 border-r border-white/50 bg-deep first:rounded-l-lg even:bg-teal last:rounded-r-lg"
                    title={`${expenseCategoryLabels[key]}: ${money(value)}`}
                  />
                )
              })}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {categoryOrder.map((key) => (
                <div key={key} className="text-xs">
                  <p className="font-semibold text-ink">● {expenseCategoryLabels[key]}</p>
                  <p className="mt-1 text-muted">
                    {money(
                      expenses.data?.categories.find((item) => item.category === key)?.totalDA ?? 0
                    )}
                  </p>
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-[24px] bg-card p-6 shadow-soft">
            <h2 className="text-[15px] font-bold text-ink">Dernières dépenses</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr className="border-b border-border">
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Objet</th>
                    <th className="pb-3 font-medium">Montant</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.data?.expenses.map((item) => (
                    <tr key={item.id} className="border-b border-border">
                      <td className="py-3">
                        {new Date(
                          `${item.occurrenceDate.slice(0, 10)}T12:00:00`
                        ).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="py-3 text-muted">
                        {expenseCategoryLabels[item.category]} · {item.description}
                      </td>
                      <td className="py-3 text-muted">{money(item.amountDA)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {expenses.isLoading && <p className="py-4 text-sm text-muted">Chargement…</p>}
              {expenses.isError && (
                <div role="alert" className="py-4 text-sm text-red-text">
                  <p>
                    {formatFrenchApiError(expenses.error, 'Impossible de charger les dépenses.')}
                  </p>
                  <Button size="sm" variant="secondary" onClick={() => void expenses.refetch()}>
                    Réessayer
                  </Button>
                </div>
              )}
              {!expenses.isLoading && !expenses.isError && !expenses.data?.expenses.length && (
                <p className="py-4 text-sm text-muted">
                  Aucune dépense enregistrée pour cette période.
                </p>
              )}
            </div>
          </section>
        </>
      )}
      {view === 'profitability' && (
        <section className="max-w-[900px] rounded-[24px] bg-card p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-[15px] font-bold text-ink">Résultat du mois</h2>
            <label className="text-sm text-muted">
              Période{' '}
              <input
                type="month"
                value={month}
                onChange={(event) => setMonth(event.target.value)}
                className="ml-2 rounded-lg border border-border px-2 py-1.5 text-ink"
              />
            </label>
          </div>
          <p className="mt-1 text-xs text-muted">En dinars algériens</p>
          {profitability.isLoading ? (
            <p className="mt-6 text-sm text-muted">Chargement…</p>
          ) : profitability.isError ? (
            <div role="alert" className="mt-6 text-sm text-red-text">
              <p>
                {formatFrenchApiError(profitability.error, 'Impossible de charger le résultat.')}
              </p>
              <Button size="sm" variant="secondary" onClick={() => void profitability.refetch()}>
                Réessayer
              </Button>
            </div>
          ) : (
            profitability.data && (
              <div className="mt-8 grid h-[280px] grid-cols-3 items-end gap-8 border-b border-border px-6 sm:px-16">
                {[
                  { label: 'Recettes', value: profitability.data.revenueDA, fill: 'bg-action' },
                  { label: 'Dépenses', value: -profitability.data.expensesDA, fill: 'bg-rose' },
                  { label: 'Résultat', value: profitability.data.resultDA, fill: 'bg-mint' }
                ].map((item) => {
                  const max = Math.max(
                    profitability.data.revenueDA,
                    profitability.data.expensesDA,
                    Math.abs(profitability.data.resultDA),
                    1
                  )
                  const height = Math.max(12, (Math.abs(item.value) / max) * 245)
                  return (
                    <div key={item.label} className="flex h-full flex-col justify-end text-center">
                      <div
                        className={`mx-auto flex w-full max-w-32 items-start justify-center rounded-t-lg p-2 text-xs font-bold text-ink ${item.fill}`}
                        style={{ height: `${height}px` }}
                      >
                        <span
                          className={
                            item.label === 'Résultat' && item.value < 0 ? 'text-red-text' : ''
                          }
                        >
                          {item.label === 'Résultat'
                            ? money(item.value)
                            : money(Math.abs(item.value))}
                        </span>
                      </div>
                      <p className="py-3 text-sm text-muted">{item.label}</p>
                    </div>
                  )
                })}
              </div>
            )
          )}
        </section>
      )}
      {view === 'acts' && (
        <section className="rounded-[24px] bg-card p-6 shadow-soft">
          <h2 className="text-[15px] font-bold text-ink">Actes du cabinet</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr className="border-b border-border">
                  <th className="pb-3 font-medium">Acte</th>
                  <th className="pb-3 font-medium">Catégorie</th>
                  <th className="pb-3 font-medium">Tarif</th>
                  <th className="pb-3 font-medium">Durée</th>
                  <th className="pb-3 font-medium">Séances</th>
                </tr>
              </thead>
              <tbody>
                {clinicActs.data?.map((act) => (
                  <tr key={act.id} className="border-b border-border">
                    <td className="py-3 font-medium">{act.name}</td>
                    <td className="py-3 text-muted">{act.category}</td>
                    <td className="py-3 text-muted">{money(act.tariffDA)}</td>
                    <td className="py-3 text-muted">{act.durationMins} min</td>
                    <td className="py-3 text-muted">{act.sessionCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {clinicActs.isLoading && <p className="py-4 text-sm text-muted">Chargement…</p>}
            {clinicActs.isError && (
              <div role="alert" className="py-4 text-sm text-red-text">
                <p>{formatFrenchApiError(clinicActs.error, 'Impossible de charger les actes.')}</p>
                <Button size="sm" variant="secondary" onClick={() => void clinicActs.refetch()}>
                  Réessayer
                </Button>
              </div>
            )}
            {!clinicActs.isLoading && !clinicActs.isError && !clinicActs.data?.length && (
              <p className="py-4 text-sm text-muted">
                Aucun acte de référence n’est encore configuré.
              </p>
            )}
          </div>
        </section>
      )}
    </main>
  )
}
