import { useMemo, useState } from 'react'
import { Save } from 'lucide-react'
import { Button } from '../../components/Button'
import type { PerioSiteRecord } from '../../types/patients'

interface PerioChartTabProps {
  perioChart: PerioSiteRecord[]
  readOnly: boolean
  onSavePerio: (records: PerioSiteRecord[]) => Promise<void>
}

const SITE_LABELS = ['MV', 'V', 'DV', 'ML', 'L', 'DL']

export function PerioChartTab({
  perioChart,
  readOnly,
  onSavePerio
}: PerioChartTabProps): React.JSX.Element {
  const [rows, setRows] = useState<PerioSiteRecord[]>(perioChart)
  const [saving, setSaving] = useState(false)

  const deepPocketsCount = useMemo(
    () =>
      rows.reduce(
        (acc, r) => acc + r.pocketDepths.filter((d) => d >= 4).length,
        0
      ),
    [rows]
  )
  const bleedingCount = useMemo(() => rows.filter((r) => r.bleeding).length, [rows])

  const updateDepth = (fdi: number, idx: number, value: number): void => {
    if (readOnly) return
    const clamped = Math.max(1, Math.min(12, value))
    setRows((prev) =>
      prev.map((r) => {
        if (r.fdi !== fdi) return r
        const nextDepths = [...r.pocketDepths] as PerioSiteRecord['pocketDepths']
        nextDepths[idx] = clamped
        return { ...r, pocketDepths: nextDepths }
      })
    )
  }

  const updateField = <K extends 'mobility' | 'recessionMm'>(
    fdi: number,
    field: K,
    value: PerioSiteRecord[K]
  ): void => {
    if (readOnly) return
    setRows((prev) => prev.map((r) => (r.fdi === fdi ? { ...r, [field]: value } : r)))
  }

  const toggleBleeding = (fdi: number): void => {
    if (readOnly) return
    setRows((prev) => prev.map((r) => (r.fdi === fdi ? { ...r, bleeding: !r.bleeding } : r)))
  }

  const handleSave = async (): Promise<void> => {
    setSaving(true)
    try {
      await onSavePerio(rows)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-3.5 rounded-[16px] border border-border bg-card p-4 shadow-soft">
      {/* Header + Clinical Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 className="text-[16px] font-bold text-ink">Charting parodontal</h2>
            <p className="text-[12px] text-muted">
              Profondeurs (mm) sur 6 sites, saignement au sondage, mobilité et récession.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                deepPocketsCount > 0 ? 'bg-rose text-red-text' : 'bg-app text-muted'
              }`}
            >
              Poches ≥ 4 mm : {deepPocketsCount}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                bleedingCount > 0 ? 'bg-amber text-amber-text' : 'bg-app text-muted'
              }`}
            >
              Saignement : {bleedingCount}/{rows.length}
            </span>
          </div>
        </div>

        {!readOnly && (
          <Button size="sm" onClick={handleSave} disabled={saving}>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Save className="size-3.5 shrink-0" />
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </span>
          </Button>
        )}
      </div>

      {/* Structured Clinical Grid */}
      <div className="overflow-x-auto rounded-[12px] border border-border">
        <table className="w-full border-collapse text-[12.5px]">
          <thead>
            <tr className="border-b border-border bg-app/80 text-[10.5px] font-bold uppercase tracking-wider text-muted">
              <th rowSpan={2} className="border-r border-border px-3 py-2 text-left">
                Dent
              </th>
              <th colSpan={3} className="border-r border-border px-2 py-1.5 text-center">
                Vestibulaire (mm)
              </th>
              <th colSpan={3} className="border-r border-border px-2 py-1.5 text-center">
                Lingual / Palatin (mm)
              </th>
              <th colSpan={3} className="px-2 py-1.5 text-center">
                Indices cliniques
              </th>
            </tr>
            <tr className="border-b border-border bg-app/50 text-[11px] font-semibold text-muted">
              {SITE_LABELS.map((lbl, i) => (
                <th
                  key={lbl}
                  className={`w-[54px] px-1.5 py-1.5 text-center ${
                    i === 2 || i === 5 ? 'border-r border-border' : ''
                  }`}
                >
                  {lbl}
                </th>
              ))}
              <th className="w-[88px] px-2 py-1.5 text-center">Saignement</th>
              <th className="w-[82px] px-2 py-1.5 text-center">Mobilité</th>
              <th className="w-[84px] px-2 py-1.5 text-center">Récession</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.fdi} className="transition-colors hover:bg-app/40">
                <td className="border-r border-border bg-app/30 px-3 py-1.5 font-bold whitespace-nowrap text-ink">
                  {row.fdi}
                </td>

                {row.pocketDepths.map((depth, idx) => (
                  <td
                    key={idx}
                    className={`p-1 text-center ${
                      idx === 2 || idx === 5 ? 'border-r border-border' : ''
                    } ${depth >= 4 ? 'bg-rose/70' : ''}`}
                  >
                    <input
                      type="number"
                      min={1}
                      max={12}
                      disabled={readOnly}
                      value={depth}
                      onChange={(e) => updateDepth(row.fdi, idx, Number(e.target.value) || 1)}
                      className={`h-[28px] w-[42px] rounded-[6px] border text-center text-[12.5px] font-semibold outline-none transition-colors ${
                        depth >= 4
                          ? 'border-danger/50 bg-white text-red-text'
                          : 'border-transparent bg-transparent text-ink hover:border-border focus:border-deep focus:bg-white'
                      }`}
                    />
                  </td>
                ))}

                <td className="px-2 py-1.5 text-center">
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => toggleBleeding(row.fdi)}
                    className={`inline-flex h-[24px] min-w-[46px] items-center justify-center rounded-full px-2 text-[11px] font-semibold transition-colors ${
                      row.bleeding
                        ? 'bg-rose text-red-text'
                        : 'bg-tint text-deep hover:bg-mint'
                    }`}
                  >
                    {row.bleeding ? 'Oui' : 'Non'}
                  </button>
                </td>

                <td className="px-1.5 py-1.5 text-center">
                  <select
                    disabled={readOnly}
                    value={row.mobility}
                    onChange={(e) =>
                      updateField(
                        row.fdi,
                        'mobility',
                        Number(e.target.value) as PerioSiteRecord['mobility']
                      )
                    }
                    className="h-[28px] rounded-[6px] border border-transparent bg-transparent px-1.5 text-[12px] font-semibold text-ink outline-none hover:border-border focus:border-deep focus:bg-white"
                  >
                    <option value={0}>0</option>
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                  </select>
                </td>

                <td className="px-1.5 py-1.5 text-center">
                  <div className="inline-flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={10}
                      disabled={readOnly}
                      value={row.recessionMm}
                      onChange={(e) =>
                        updateField(row.fdi, 'recessionMm', Math.max(0, Number(e.target.value) || 0))
                      }
                      className="h-[28px] w-[36px] rounded-[6px] border border-transparent bg-transparent text-center text-[12px] font-semibold text-ink outline-none hover:border-border focus:border-deep focus:bg-white"
                    />
                    <span className="text-[11px] text-muted">mm</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
