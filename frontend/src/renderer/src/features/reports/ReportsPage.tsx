import { useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Download, FileBarChart2, Play } from 'lucide-react'
import { getReport, runReportBuilder, type ReportData, type ReportKey } from '../../api/reports.api'
import { Button } from '../../components/Button'
import { ModuleWorkspacePage } from '../operations/ModuleWorkspacePage'
import { useAuth } from '../../hooks/useAuth'
import { formatFrenchApiError } from '../../lib/apiError'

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
  newPatientTargetPercentage: 'Cible nouveaux patients',
  targetPercentage: 'Cible',
  retainedNewPatients: 'Nouveaux patients retenus',
  retentionPercentage: 'Rétention',
  lostFollowupPatients: 'Perdus de vue',
  noShows: 'Absences',
  appointmentCount: 'Rendez-vous',
  appointments: 'Rendez-vous',
  completedAppointments: 'Rendez-vous terminés',
  absenceRate: 'Taux d’absence',
  referencePercentage: 'Référence',
  patientsPerDay: 'Patients par jour',
  completedVisits: 'Visites terminées',
  queueVisits: 'Passages en file',
  averageWaitMinutes: 'Attente moyenne (min)',
  estimatedTimeGainedMinutes: 'Temps gagné estimé (min)',
  revenueDA: 'Recettes',
  averageMinutes: 'Attente moyenne (min)',
  under20MinutesPercentage: 'Attente < 20 min',
  measuredIntervals: 'Mesures disponibles',
  presented: 'Devis présentés',
  accepted: 'Devis acceptés',
  acceptancePercentage: 'Taux d’acceptation',
  started: 'Commencés',
  completed: 'Terminés',
  totalDA: 'Montant',
  planCount: 'Plans concernés',
  remainingBalanceDA: 'Reste dû',
  ageDays: 'Ancienneté (j)',
  band: 'Tranche',
  patientName: 'Patient',
  workCategory: 'Catégorie',
  category: 'Catégorie',
  month: 'Période',
  status: 'Statut',
  label: 'Libellé',
  count: 'Nombre',
  percentage: 'Pourcentage'
}
const formatValue = (key: string, value: unknown): string => {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>
    if (typeof obj.description === 'string') return obj.description
    if (typeof obj.totalPriceDA === 'number')
      return `${new Intl.NumberFormat('fr-DZ').format(obj.totalPriceDA)} DA`
    return '—'
  }
  if (typeof value !== 'number') {
    const str = String(value)
    if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
      const parsed = new Date(str)
      if (!Number.isNaN(parsed.getTime())) return parsed.toLocaleDateString('fr-FR')
    }
    return str.replaceAll('_', ' ')
  }
  if (key.toLowerCase().includes('percentage') || key.toLowerCase().includes('rate'))
    return `${value} %`
  if (key.endsWith('DA') || ['amount', 'value'].includes(key))
    return `${new Intl.NumberFormat('fr-DZ').format(value)} DA`
  return new Intl.NumberFormat('fr-DZ').format(value)
}

function SeriesChart({
  rows,
  mode,
  labelKey,
  valueKey
}: {
  rows: Record<string, unknown>[]
  mode: 'bar' | 'line'
  labelKey: string
  valueKey: string
}): React.JSX.Element | null {
  if (!rows.length) return null
  const points = rows.map((row) => ({
    label: String(row[labelKey] ?? '—').replaceAll('_', ' '),
    value: typeof row[valueKey] === 'number' ? (row[valueKey] as number) : 0
  }))
  const min = Math.min(0, ...points.map((p) => p.value))
  const max = Math.max(0, ...points.map((p) => p.value))
  const span = Math.max(max - min, 1)
  if (mode === 'line') {
    const step = points.length > 1 ? 580 / (points.length - 1) : 0
    const coords = points
      .map((p, i) => `${35 + i * step},${150 - ((p.value - min) / span) * 120}`)
      .join(' ')
    return (
      <svg role="img" aria-label="Graphique linéaire" viewBox="0 0 650 185" className="h-52 w-full">
        <path d="M35 30H615M35 70H615M35 110H615M35 150H615" stroke="#eaf1f1" />
        <polyline
          points={coords}
          fill="none"
          stroke="#0d9488"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((p, i) => (
          <g key={`${p.label}-${i}`}>
            <circle
              cx={35 + i * step}
              cy={150 - ((p.value - min) / span) * 120}
              r="4"
              fill="#0f766e"
            >
              <title>{`${p.label}: ${formatValue(valueKey, p.value)}`}</title>
            </circle>
            <text x={35 + i * step} y="174" textAnchor="middle" fontSize="10" fill="#5b6b73">
              {p.label.slice(0, 12)}
            </text>
          </g>
        ))}
      </svg>
    )
  }
  return (
    <div className="flex flex-col gap-3">
      {points.map((p, i) => (
        <div
          key={`${p.label}-${i}`}
          className="grid grid-cols-[minmax(90px,160px)_1fr_auto] items-center gap-3 text-xs"
        >
          <span className="truncate text-muted">{p.label}</span>
          <div className="h-4 overflow-hidden rounded-full bg-tint">
            <div
              className="h-full rounded-full bg-teal"
              style={{
                width: `${Math.max(p.value > 0 ? 3 : 0, (Math.abs(p.value) / max) * 100)}%`
              }}
              title={`${p.label}: ${formatValue(valueKey, p.value)}`}
            />
          </div>
          <strong className="text-ink">{formatValue(valueKey, p.value)}</strong>
        </div>
      ))}
    </div>
  )
}

function ResultView({
  data,
  chartType = 'bar'
}: {
  data: ReportData
  chartType?: 'bar' | 'line' | 'table'
}): React.JSX.Element {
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
    'acquisitionSources',
    'measure',
    'dimension',
    'chartType',
    'trend',
    'distribution',
    'bands',
    'funnel',
    'revenueByCategory'
  ])
  const metrics = Object.entries(data).filter(
    ([key, value]) => !ignored.has(key) && typeof value === 'number'
  )
  const rows = Array.isArray(data.rows) ? (data.rows as Record<string, unknown>[]) : []
  const trendRows = Array.isArray(data.trend) ? (data.trend as Record<string, unknown>[]) : []
  const bandRows = Array.isArray(data.bands) ? (data.bands as Record<string, unknown>[]) : []
  const funnelRows = Array.isArray(data.funnel) ? (data.funnel as Record<string, unknown>[]) : []
  const chartRows = trendRows.length
    ? trendRows
    : bandRows.length
      ? bandRows
      : funnelRows.length
        ? funnelRows
        : rows
  const firstRow = chartRows[0]
  const labelKey = firstRow
    ? (Object.keys(firstRow).find(
        (k) => typeof firstRow[k] === 'string' && k !== 'id' && k !== 'patientId'
      ) ?? Object.keys(firstRow)[0])
    : ''
  const valueKey = firstRow
    ? (Object.keys(firstRow).find(
        (k) =>
          typeof firstRow[k] === 'number' &&
          k !== 'ageDays' &&
          k !== 'presented' &&
          k !== 'accepted' &&
          k !== 'versionCount'
      ) ??
      Object.keys(firstRow).find((k) => typeof firstRow[k] === 'number' && k !== 'versionCount') ??
      '')
    : ''
  return (
    <div className="flex flex-col gap-5">
      {data.sourceAvailable === false && (
        <p className="rounded-xl bg-app p-3 text-sm text-muted">
          Aucune source d’acquisition n’est enregistrée pour les patients.
        </p>
      )}
      {metrics.length > 0 && (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map(([key, value]) => (
            <article key={key} className="rounded-2xl bg-card p-5 shadow-soft">
              <p className="text-sm text-muted">{keyLabels[key] ?? key}</p>
              <strong className="mt-2 block text-2xl text-ink">{formatValue(key, value)}</strong>
            </article>
          ))}
        </section>
      )}
      {chartType !== 'table' && chartRows.length > 0 && labelKey && valueKey && (
        <section className="rounded-2xl bg-card p-5 shadow-soft">
          <h2 className="mb-4 font-bold">
            {trendRows.length
              ? 'Évolution'
              : bandRows.length
                ? 'Ancienneté des soldes'
                : funnelRows.length
                  ? 'Entonnoir des devis'
                  : 'Graphique'}
          </h2>
          <SeriesChart
            rows={chartRows}
            mode={trendRows.length ? 'line' : chartType}
            labelKey={labelKey}
            valueKey={valueKey}
          />
        </section>
      )}
      {rows.length > 0 &&
        (() => {
          const hiddenCols = new Set(['id', 'patientId', 'currentVersion'])
          const columns = Object.keys(rows[0]).filter((key) => !hiddenCols.has(key))
          return (
            <section className="overflow-hidden rounded-2xl bg-card p-5 shadow-soft">
              <h2 className="font-bold">Détail</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-muted">
                    <tr>
                      {columns.map((key) => (
                        <th className="border-b border-border px-2 py-2" key={key}>
                          {keyLabels[key] ?? key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr key={index}>
                        {columns.map((key) => (
                          <td className="border-b border-border px-2 py-3" key={key}>
                            {formatValue(key, row[key])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )
        })()}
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
    const escape = (value: unknown): string => {
      let text = String(value ?? '')
      if (/^[=+@\t\r]/.test(text) || (/^-/.test(text) && !/^-?\d+(?:\.\d+)?$/.test(text)))
        text = `'${text}`
      return `"${text.replaceAll('"', '""')}"`
    }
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
  const activeData = report.data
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
    <main id="report-print" className="mx-auto flex max-w-[1180px] flex-col gap-5">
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
          {formatFrenchApiError(report.error, 'Impossible de charger ce rapport.')}
        </div>
      ) : (
        <ResultView data={report.data ?? { reportKey: selected, available: false }} />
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
            {formatFrenchApiError(builder.error, 'Impossible de générer ce rapport.')}
          </p>
        )}
        {builder.data && (
          <div className="mt-5">
            <ResultView data={builder.data} chartType={chartType} />
          </div>
        )}
      </section>
    </main>
  )
}
