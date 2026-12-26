import { useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Download, FileBarChart2, Play } from 'lucide-react'
import { getReport, runReportBuilder, type ReportData, type ReportKey } from '../../api/reports.api'
import { Button } from '../../components/Button'
import { ModuleWorkspacePage } from '../operations/ModuleWorkspacePage'
import { useAuth } from '../../hooks/useAuth'

const reportList: { key: ReportKey; title: string; description: string }[] = [
  {
    key: 'overview',
    title: 'Aperçu des rapports',
    description: 'Indicateurs de la période et activité du cabinet.'
  },
  {
    key: 'activity',
    title: 'Activité et productivité',
    description: 'Visites, attente et temps gagné estimé.'
  },
  {
    key: 'acquisition',
    title: 'Nouveaux patients et acquisition',
    description: 'Nouveaux dossiers et origine enregistrée.'
  },
  {
    key: 'absences',
    title: 'Absences et annulations',
    description: 'Rendez-vous marqués absents et taux associé.'
  },
  {
    key: 'revenue',
    title: 'Recettes',
    description: 'Encaissements par période et catégorie de soins.'
  },
  {
    key: 'receivables',
    title: 'Recouvrement',
    description: 'Soldes ouverts et ancienneté des plans.'
  },
  {
    key: 'estimates',
    title: 'Plans et acceptation',
    description: 'Devis présentés, acceptés, commencés et terminés.'
  },
  {
    key: 'retention',
    title: 'Rétention et perdus de vue',
    description: 'Suivi des nouveaux patients et dossiers sans visite récente.'
  },
  {
    key: 'demographics',
    title: 'Démographie',
    description: 'Tranches d’âge et communes représentées.'
  },
  {
    key: 'waiting',
    title: 'Temps d’attente',
    description: 'Durée mesurée entre arrivée et entrée au fauteuil.'
  },
  {
    key: 'satisfaction',
    title: 'Satisfaction des patients',
    description: 'Résultats de satisfaction et NPS.'
  },
  {
    key: 'lab-stock',
    title: 'Laboratoire et stock',
    description: 'Délais de réalisation et articles à surveiller.'
  }
]
const today = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(new Date())
const monthStart = (): string => `${today().slice(0, 7)}-01`
const keyLabels: Record<string, string> = {
  newPatients: 'Nouveaux patients',
  newPatientCount: 'Nouveaux patients',
  retainedNewPatients: 'Nouveaux patients retenus',
  retentionPercentage: 'Rétention',
  lostFollowupPatients: 'Perdus de vue',
  noShows: 'Absences',
  appointmentCount: 'Rendez-vous',
  appointments: 'Rendez-vous',
  absenceRate: 'Taux d’absence',
  patientsPerDay: 'Visites terminées',
  revenueDA: 'Recettes',
  averageMinutes: 'Attente moyenne',
  measuredIntervals: 'Mesures disponibles',
  presented: 'Devis présentés',
  accepted: 'Devis acceptés',
  acceptancePercentage: 'Taux d’acceptation',
  started: 'Commencés',
  completed: 'Terminés',
  totalDA: 'Montant'
}
const formatValue = (key: string, value: unknown): string => {
  if (typeof value !== 'number') return String(value ?? '—')
  if (key.toLowerCase().includes('percentage') || key.toLowerCase().includes('rate'))
    return `${value} %`
  if (key.toLowerCase().includes('da') || key === 'totalDA')
    return `${new Intl.NumberFormat('fr-DZ').format(value)} DA`
  return new Intl.NumberFormat('fr-DZ').format(value)
}

function ResultView({ data }: { data: ReportData }): React.JSX.Element {
  if (!data.available)
    return (
      <div className="rounded-2xl border border-border bg-app p-6 text-sm text-muted">
        {data.message ??
          'Aucune donnée pour cette période. Modifiez la période pour voir d’autres résultats.'}
      </div>
    )
  const ignored = new Set([
    'available',
    'reportKey',
    'period',
    'rows',
    'message',
    'sourceAvailable',
    'acquisitionSources'
  ])
  const metrics = Object.entries(data).filter(
    ([key, value]) => !ignored.has(key) && typeof value === 'number'
  )
  const rows = Array.isArray(data.rows) ? (data.rows as Record<string, unknown>[]) : []
  return (
    <div className="flex flex-col gap-5">
      {data.sourceAvailable === false && (
        <p className="rounded-xl bg-app p-3 text-sm text-muted">
          Aucune source d’acquisition n’est enregistrée pour les patients.
        </p>
      )}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(([key, value]) => (
          <article key={key} className="rounded-2xl bg-card p-5 shadow-soft">
            <p className="text-sm text-muted">{keyLabels[key] ?? key}</p>
            <strong className="mt-2 block text-2xl text-ink">{formatValue(key, value)}</strong>
          </article>
        ))}
      </section>
      {rows.length > 0 && (
        <section className="overflow-hidden rounded-2xl bg-card p-5 shadow-soft">
          <h2 className="font-bold">Détail</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted">
                <tr>
                  {Object.keys(rows[0]).map((key) => (
                    <th className="border-b border-border px-2 py-2" key={key}>
                      {keyLabels[key] ?? key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index}>
                    {Object.entries(row).map(([key, value]) => (
                      <td className="border-b border-border px-2 py-3" key={key}>
                        {formatValue(key, value)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {!metrics.length && !rows.length && (
        <div className="rounded-2xl border border-border bg-app p-6 text-sm text-muted">
          Aucune donnée pour cette période. Modifiez la période pour voir d’autres résultats.
        </div>
      )}
    </div>
  )
}

export function ReportsPage(): React.JSX.Element {
  const { persona } = useAuth()
  const [selected, setSelected] = useState<ReportKey>('overview')
  const [from, setFrom] = useState(monthStart)
  const [to, setTo] = useState(today)
  const [measure, setMeasure] = useState<
    'collections' | 'appointments' | 'newPatients' | 'acceptanceRate'
  >('collections')
  const [dimension, setDimension] = useState<'month' | 'category' | 'status'>('month')
  const [chartType, setChartType] = useState<'bar' | 'line' | 'table'>('bar')
  const [exportFormat, setExportFormat] = useState<'csv' | 'pdf'>('pdf')
  const report = useQuery({
    queryKey: ['report', selected, from, to],
    queryFn: () => getReport(selected, from, to),
    enabled: persona.role === 'DENTIST' && !!from && !!to && from <= to
  })
  const builder = useMutation({
    mutationFn: () => runReportBuilder({ from, to, measure, dimension, chartType })
  })
  const current = reportList.find((item) => item.key === selected)!
  const exportCsv = (data: ReportData): void => {
    const rows = Array.isArray(data.rows)
      ? (data.rows as Record<string, unknown>[])
      : Object.entries(data)
          .filter(([, value]) => typeof value !== 'object')
          .map(([metric, value]) => ({ metric, value }))
    const columns = rows.length ? Object.keys(rows[0]) : []
    const escape = (value: unknown): string => `"${String(value ?? '').replaceAll('"', '""')}"`
    const csv = [
      columns.map(escape).join(','),
      ...rows.map((row) => columns.map((column) => escape(row[column])).join(','))
    ].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `oralia-${selected}-${from}-${to}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
  }
  const activeData = builder.data ?? report.data
  const shortcuts = useMemo(() => {
    const end = today()
    return [
      { label: 'Mois', start: monthStart(), end },
      {
        label: '30 jours',
        start: (() => {
          const date = new Date(`${end}T12:00:00Z`)
          date.setUTCDate(date.getUTCDate() - 29)
          return date.toISOString().slice(0, 10)
        })(),
        end
      },
      { label: 'Année', start: `${end.slice(0, 4)}-01-01`, end }
    ]
  }, [])
  if (persona.role !== 'DENTIST')
    return (
      <ModuleWorkspacePage
        title="Rapports & analyses"
        subtitle="Accès réservé au Dentiste."
        allowedRoles={['DENTIST']}
      />
    )
  return (
    <main className="mx-auto flex max-w-[1180px] flex-col gap-5">
      <header className="flex items-start gap-3">
        <FileBarChart2 className="mt-1 size-7 text-deep" />
        <div>
          <h1 className="text-[32px] font-bold leading-10 tracking-[-0.02em] text-ink">
            Rapports & analyses
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            Indicateurs et activité du cabinet · accès Dentiste uniquement.
          </p>
        </div>
      </header>
      <section className="rounded-[20px] bg-card p-4 shadow-soft">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-semibold text-muted">
            Du
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="mt-1 block h-10 rounded-xl border border-border px-3 text-sm text-ink"
            />
          </label>
          <label className="text-xs font-semibold text-muted">
            Au
            <input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="mt-1 block h-10 rounded-xl border border-border px-3 text-sm text-ink"
            />
          </label>
          {shortcuts.map((item) => (
            <button
              key={item.label}
              className="h-10 rounded-xl bg-app px-3 text-sm font-semibold text-muted hover:text-ink"
              onClick={() => {
                setFrom(item.start)
                setTo(item.end)
              }}
            >
              {item.label}
            </button>
          ))}
          <label className="text-xs font-semibold text-muted">
            Format
            <select
              value={exportFormat}
              onChange={(event) => setExportFormat(event.target.value as typeof exportFormat)}
              className="mt-1 block h-10 rounded-xl border border-border bg-card px-3 text-sm text-ink"
            >
              <option value="pdf">PDF · impression</option>
              <option value="csv">CSV · données</option>
            </select>
          </label>
          <Button
            variant="secondary"
            className="ml-auto"
            disabled={!activeData?.available}
            onClick={() => {
              if (!activeData?.available) return
              if (exportFormat === 'csv') exportCsv(activeData)
              else window.print()
            }}
          >
            <Download className="size-4" />
            Exporter
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted">
          Destinataire : téléchargement local · aucun envoi externe configuré.
        </p>
        {from > to && (
          <p className="mt-2 text-sm text-red-text">
            La date de début doit précéder la date de fin.
          </p>
        )}
      </section>
      <nav className="flex flex-wrap gap-2">
        {reportList.map((item) => (
          <button
            key={item.key}
            onClick={() => {
              setSelected(item.key)
              builder.reset()
            }}
            className={`rounded-full px-3 py-2 text-sm font-semibold ${selected === item.key ? 'bg-button text-white' : 'bg-card text-muted shadow-soft'}`}
          >
            {item.title}
          </button>
        ))}
      </nav>
      <header>
        <h2 className="text-xl font-bold text-ink">{current.title}</h2>
        <p className="mt-1 text-sm text-muted">{current.description}</p>
      </header>
      {report.isLoading ? (
        <div className="rounded-2xl bg-card p-8 text-sm text-muted">Chargement du rapport…</div>
      ) : report.isError ? (
        <div role="alert" className="rounded-2xl bg-card p-6 text-sm text-red-text">
          Impossible de charger ce rapport.
        </div>
      ) : (
        <ResultView data={activeData ?? { reportKey: selected, available: false }} />
      )}
      <section className="rounded-[20px] bg-card p-5 shadow-soft">
        <h2 className="font-bold">Construire un rapport</h2>
        <p className="mt-1 text-sm text-muted">
          Agrégations disponibles, sans requête libre sur les données.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-xs font-semibold text-muted">
            Mesure
            <select
              value={measure}
              onChange={(event) => setMeasure(event.target.value as typeof measure)}
              className="mt-1 block h-10 rounded-xl border border-border bg-card px-3 text-sm text-ink"
            >
              <option value="collections">Recettes</option>
              <option value="appointments">Rendez-vous</option>
              <option value="newPatients">Nouveaux patients</option>
              <option value="acceptanceRate">Acceptation des devis</option>
            </select>
          </label>
          <label className="text-xs font-semibold text-muted">
            Dimension
            <select
              value={dimension}
              onChange={(event) => setDimension(event.target.value as typeof dimension)}
              className="mt-1 block h-10 rounded-xl border border-border bg-card px-3 text-sm text-ink"
            >
              <option value="month">Période</option>
              <option value="category">Catégorie</option>
              <option value="status">Statut</option>
            </select>
          </label>
          <label className="text-xs font-semibold text-muted">
            Affichage
            <select
              value={chartType}
              onChange={(event) => setChartType(event.target.value as typeof chartType)}
              className="mt-1 block h-10 rounded-xl border border-border bg-card px-3 text-sm text-ink"
            >
              <option value="bar">Barres</option>
              <option value="line">Ligne</option>
              <option value="table">Tableau</option>
            </select>
          </label>
          <Button onClick={() => builder.mutate()} disabled={builder.isPending || from > to}>
            <Play className="size-4" />
            Générer
          </Button>
        </div>
        {builder.isError && (
          <p role="alert" className="mt-3 text-sm text-red-text">
            Impossible de générer ce rapport.
          </p>
        )}
        {builder.data && (
          <div className="mt-5">
            <ResultView data={builder.data} />
          </div>
        )}
      </section>
    </main>
  )
}
