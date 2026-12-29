import { useMemo, useState } from 'react'
import { Check, Eraser, Lock, MousePointerClick, Save } from 'lucide-react'
import {
  FDI_LOWER_LEFT,
  FDI_LOWER_RIGHT,
  FDI_UPPER_LEFT,
  FDI_UPPER_RIGHT
} from '../../data/dentalConstants'
import { Button } from '../../components/Button'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { StatusPill } from '../../components/StatusPill'
import type { ToothCondition, ToothRecord, ToothSurface } from '../../types/patients'

const CONDITION_META: Record<
  ToothCondition,
  {
    label: string
    fill: string
    stroke: string
    text: string
    dot: string
    pillActive: string
  }
> = {
  HEALTHY: {
    label: 'Saine',
    fill: '#ffffff',
    stroke: '#cbd5e1',
    text: '#0f1f24',
    dot: '#94a3b8',
    pillActive: 'border-deep bg-tint text-deep'
  },
  CARIES: {
    label: 'Carie',
    fill: '#ffe4e6',
    stroke: '#e11d48',
    text: '#a61b40',
    dot: '#e11d48',
    pillActive: 'border-danger bg-rose text-red-text'
  },
  FILLED: {
    label: 'Obturée',
    fill: '#ccfbf1',
    stroke: '#0d9488',
    text: '#0f766e',
    dot: '#14b8a6',
    pillActive: 'border-teal bg-mint text-deep'
  },
  CROWN: {
    label: 'Couronne',
    fill: '#f4eefe',
    stroke: '#7c3aed',
    text: '#6d28d9',
    dot: '#7c3aed',
    pillActive: 'border-violet bg-new-tint text-violet'
  },
  ENDO: {
    label: 'Endodontie',
    fill: '#fef3c7',
    stroke: '#d97706',
    text: '#885507',
    dot: '#f59e0b',
    pillActive: 'border-warning bg-amber text-amber-text'
  },
  IMPLANT: {
    label: 'Implant',
    fill: '#e0f2fe',
    stroke: '#0284c7',
    text: '#0369a1',
    dot: '#0284c7',
    pillActive: 'border-sky-600 bg-sky-50 text-sky-800'
  },
  MISSING: {
    label: 'Absente',
    fill: '#e2e8f0',
    stroke: '#94a3b8',
    text: '#64748b',
    dot: '#94a3b8',
    pillActive: 'border-muted bg-app text-muted'
  },
  EXTRACTION_PLANNED: {
    label: 'Extraction',
    fill: '#fff1f3',
    stroke: '#be123c',
    text: '#9f1239',
    dot: '#be123c',
    pillActive: 'border-danger bg-rose text-red-text'
  },
  BRIDGE: {
    label: 'Bridge',
    fill: '#ede9fe',
    stroke: '#6d28d9',
    text: '#5b21b6',
    dot: '#8b5cf6',
    pillActive: 'border-violet bg-new-tint text-violet'
  }
}

const SURFACES: ToothSurface[] = ['M', 'D', 'O', 'V', 'L']

interface ArchSlot {
  fdi: number
  x: number
  y: number
  angle: number
  kind: 'molar' | 'premolar' | 'anterior'
}

function toothKind(fdi: number): 'molar' | 'premolar' | 'anterior' {
  const unit = fdi % 10
  if (unit >= 6) return 'molar'
  if (unit >= 4) return 'premolar'
  return 'anterior'
}

function buildArchPositions(): ArchSlot[] {
  const slots: ArchSlot[] = []
  const cx = 340

  // Upper arch: 18..11 (left side) and 21..28 (right side)
  const upperOrder = [...FDI_UPPER_RIGHT, ...FDI_UPPER_LEFT]
  upperOrder.forEach((fdi, i) => {
    // t goes from 0 (tooth 18, bottom-left of upper arch) to 1 (tooth 28, bottom-right)
    const t = i / (upperOrder.length - 1)
    const theta = Math.PI * (1 - t) // PI -> 0
    const rx = 215
    const ry = 205
    const x = cx + rx * Math.cos(theta)
    const y = 248 - ry * Math.sin(theta)
    const angle = ((theta - Math.PI / 2) * 180) / Math.PI
    slots.push({ fdi, x, y, angle: -angle * 0.65, kind: toothKind(fdi) })
  })

  // Lower arch: 48..41 (left side) and 31..38 (right side)
  const lowerOrder = [...FDI_LOWER_RIGHT, ...FDI_LOWER_LEFT]
  lowerOrder.forEach((fdi, i) => {
    const t = i / (lowerOrder.length - 1)
    const theta = Math.PI * (1 - t) // PI -> 0
    const rx = 215
    const ry = 205
    const x = cx + rx * Math.cos(theta)
    const y = 322 + ry * Math.sin(theta)
    const angle = ((theta - Math.PI / 2) * 180) / Math.PI
    slots.push({ fdi, x, y, angle: angle * 0.65, kind: toothKind(fdi) })
  })

  return slots
}

const ARCH_SLOTS = buildArchPositions()

interface OdontogramTabProps {
  odontogram: ToothRecord[]
  readOnly: boolean
  onSaveTooth: (tooth: ToothRecord) => Promise<void>
}

export function OdontogramTab({
  odontogram,
  readOnly,
  onSaveTooth
}: OdontogramTabProps): React.JSX.Element {
  const [selectedFdi, setSelectedFdi] = useState<number | null>(null)
  const [draft, setDraft] = useState<ToothRecord | null>(null)
  const [activeBrush, setActiveBrush] = useState<ToothCondition | null>(null)
  const [saving, setSaving] = useState(false)

  const getTooth = (fdi: number): ToothRecord =>
    odontogram.find((t) => t.fdi === fdi) ?? {
      fdi,
      condition: 'HEALTHY',
      surfaces: [],
      notes: '',
      updatedAt: '2026-12-29',
      history: []
    }

  const conditionCounts = useMemo(() => {
    const counts: Partial<Record<ToothCondition, number>> = {}
    for (const t of odontogram) {
      if (t.condition !== 'HEALTHY') {
        counts[t.condition] = (counts[t.condition] ?? 0) + 1
      }
    }
    return counts
  }, [odontogram])

  const treatedTeeth = useMemo(
    () => odontogram.filter((t) => t.condition !== 'HEALTHY'),
    [odontogram]
  )

  const handleToothClick = async (fdi: number): Promise<void> => {
    const current = getTooth(fdi)
    if (!readOnly && activeBrush !== null) {
      await onSaveTooth({
        ...current,
        condition: activeBrush,
        updatedAt: new Date().toISOString().slice(0, 10)
      })
      return
    }
    setSelectedFdi(fdi)
    setDraft(structuredClone(current))
  }

  const toggleSurface = (surface: ToothSurface): void => {
    if (!draft || readOnly) return
    const exists = draft.surfaces.includes(surface)
    setDraft({
      ...draft,
      surfaces: exists
        ? draft.surfaces.filter((s) => s !== surface)
        : [...draft.surfaces, surface]
    })
  }

  const handleSave = async (): Promise<void> => {
    if (!draft || readOnly) return
    setSaving(true)
    try {
      await onSaveTooth({
        ...draft,
        updatedAt: new Date().toISOString().slice(0, 10)
      })
      setSelectedFdi(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-5 rounded-[20px] border border-border bg-card p-5 shadow-soft">
      {/* Unified Header + Single-Row Brush Bar */}
      <div className="flex flex-col gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[18px] font-bold text-ink">Odontogramme</h2>
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-medium text-muted">Numérotation FDI</span>
            {readOnly && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-app px-2.5 py-0.5 text-[12px] font-semibold text-muted">
                <Lock className="size-3 shrink-0" />
                Lecture seule
              </span>
            )}
          </div>
        </div>

        {/* Compact Single-Row Brush Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveBrush(null)}
            className={`inline-flex h-[32px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold whitespace-nowrap transition-colors ${
              activeBrush === null
                ? 'border-deep bg-tint text-deep'
                : 'border-border bg-app text-muted hover:text-ink'
            }`}
          >
            <MousePointerClick className="size-3.5 shrink-0" />
            Fiche dent
          </button>

          {!readOnly && (
            <>
              {(
                ['CARIES', 'FILLED', 'CROWN', 'ENDO', 'IMPLANT', 'MISSING'] as ToothCondition[]
              ).map((key) => {
                const meta = CONDITION_META[key]
                const count = conditionCounts[key]
                const isActive = activeBrush === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveBrush(isActive ? null : key)}
                    className={`inline-flex h-[32px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold whitespace-nowrap transition-all ${
                      isActive
                        ? `${meta.pillActive} shadow-xs`
                        : 'border-border bg-card text-ink hover:bg-app'
                    }`}
                  >
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.dot }}
                    />
                    <span>{meta.label}</span>
                    {count ? (
                      <span className="rounded-full bg-app px-1.5 text-[11px] font-bold text-ink">
                        {count}
                      </span>
                    ) : null}
                  </button>
                )
              })}

              <button
                type="button"
                onClick={() => setActiveBrush(activeBrush === 'HEALTHY' ? null : 'HEALTHY')}
                className={`inline-flex h-[32px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold whitespace-nowrap transition-colors ${
                  activeBrush === 'HEALTHY'
                    ? 'border-deep bg-tint text-deep'
                    : 'border-border bg-card text-muted hover:bg-app hover:text-ink'
                }`}
              >
                <Eraser className="size-3.5 shrink-0" />
                Gomme
              </button>
            </>
          )}
        </div>
      </div>

      {/* Anatomical Arch Canvas + Treated Summary */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-[18px] bg-app/60 p-3 xl:col-span-8">
          <svg
            viewBox="0 0 680 570"
            className="h-auto w-full max-w-[520px] select-none"
            role="img"
            aria-label="Odontogramme anatomique FDI"
          >
            {/* Subtle arch guide labels */}
            <text
              x="340"
              y="22"
              textAnchor="middle"
              className="fill-muted text-[11px] font-bold uppercase tracking-widest"
            >
              Arcade supérieure (Q1 · Q2)
            </text>
            <line
              x1="70"
              y1="285"
              x2="610"
              y2="285"
              stroke="#dbe6e6"
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />
            <line
              x1="340"
              y1="36"
              x2="340"
              y2="534"
              stroke="#dbe6e6"
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />
            <text
              x="64"
              y="289"
              textAnchor="middle"
              className="fill-muted text-[11px] font-bold"
            >
              D
            </text>
            <text
              x="616"
              y="289"
              textAnchor="middle"
              className="fill-muted text-[11px] font-bold"
            >
              G
            </text>
            <text
              x="340"
              y="558"
              textAnchor="middle"
              className="fill-muted text-[11px] font-bold uppercase tracking-widest"
            >
              Arcade inférieure (Q4 · Q3)
            </text>

            {ARCH_SLOTS.map((slot) => {
              const tooth = getTooth(slot.fdi)
              const meta = CONDITION_META[tooth.condition]
              const isSelected = selectedFdi === slot.fdi

              const w = slot.kind === 'molar' ? 36 : slot.kind === 'premolar' ? 30 : 26
              const h = slot.kind === 'molar' ? 34 : slot.kind === 'premolar' ? 30 : 32
              const rx = slot.kind === 'molar' ? 10 : slot.kind === 'premolar' ? 12 : 10

              return (
                <g
                  key={slot.fdi}
                  transform={`translate(${slot.x}, ${slot.y}) rotate(${slot.angle})`}
                  onClick={() => void handleToothClick(slot.fdi)}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                >
                  <title>{`Dent ${slot.fdi} · ${meta.label}`}</title>
                  <rect
                    x={-w / 2}
                    y={-h / 2}
                    width={w}
                    height={h}
                    rx={rx}
                    fill={meta.fill}
                    stroke={isSelected ? '#0f766e' : meta.stroke}
                    strokeWidth={isSelected ? 3 : 1.75}
                    strokeDasharray={
                      tooth.condition === 'MISSING' || tooth.condition === 'EXTRACTION_PLANNED'
                        ? '4 2'
                        : undefined
                    }
                  />
                  {/* Subtle anatomical occlusal fissure line for molars/premolars */}
                  {slot.kind !== 'anterior' && (
                    <path
                      d={`M ${-w / 4} 0 Q 0 ${slot.kind === 'molar' ? 4 : 2} ${w / 4} 0`}
                      fill="none"
                      stroke={meta.stroke}
                      strokeOpacity="0.35"
                      strokeWidth="1.2"
                    />
                  )}
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill={meta.text}
                    fontSize="11"
                    fontWeight="700"
                    transform={`rotate(${-slot.angle})`}
                  >
                    {slot.fdi}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        {/* Right: Treated teeth compact list */}
        <div className="flex flex-col gap-2 xl:col-span-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-bold uppercase tracking-wide text-muted">
              Dents traitées ({treatedTeeth.length})
            </h3>
          </div>

          {treatedTeeth.length === 0 ? (
            <div className="rounded-[10px] bg-app px-3 py-2.5 text-[12px] text-muted">
              Toutes les dents sont saines. Utilisez un pinceau ou cliquez sur une dent.
            </div>
          ) : (
            <div className="flex max-h-[420px] flex-col divide-y divide-border overflow-y-auto rounded-[12px] border border-border bg-app/40">
              {treatedTeeth.map((t) => {
                const meta = CONDITION_META[t.condition]
                return (
                  <button
                    key={t.fdi}
                    type="button"
                    onClick={() => {
                      setSelectedFdi(t.fdi)
                      setDraft(structuredClone(t))
                    }}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-tint/60"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[12.5px] font-bold text-ink">Dent {t.fdi}</span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                          style={{ backgroundColor: meta.fill, color: meta.text }}
                        >
                          {meta.label}
                        </span>
                        {t.surfaces.length > 0 && (
                          <span className="text-[11px] font-semibold text-muted">
                            {t.surfaces.join('·')}
                          </span>
                        )}
                      </div>
                      {t.notes && (
                        <p className="mt-0.5 truncate text-[11px] text-muted">{t.notes}</p>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* E22: Fiche dent */}
      <SlideOverDrawer
        open={selectedFdi !== null && draft !== null}
        title={`Fiche dent ${selectedFdi ?? ''}`}
        subtitle={
          readOnly
            ? 'Consultation en lecture seule (Assistante).'
            : 'Modifiez l’état, les faces concernées et les notes cliniques.'
        }
        onClose={() => setSelectedFdi(null)}
        footer={
          !readOnly ? (
            <Button onClick={handleSave} disabled={saving}>
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <Save className="size-4 shrink-0" />
                {saving ? 'Enregistrement…' : 'Enregistrer la dent'}
              </span>
            </Button>
          ) : undefined
        }
      >
        {draft && (
          <div className="flex flex-col gap-5">
            <div>
              <div className="mb-2 text-[13px] font-semibold text-ink">État clinique</div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(CONDITION_META) as ToothCondition[]).map((cond) => (
                  <button
                    key={cond}
                    type="button"
                    disabled={readOnly}
                    onClick={() => setDraft({ ...draft, condition: cond })}
                    className={`flex items-center justify-between rounded-[10px] border px-3 py-2 text-[13px] font-semibold ${
                      draft.condition === cond
                        ? 'border-deep bg-tint text-deep'
                        : 'border-border bg-app text-ink'
                    }`}
                  >
                    <span>{CONDITION_META[cond].label}</span>
                    {draft.condition === cond && <Check className="size-4 shrink-0" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-[13px] font-semibold text-ink">Faces concernées</div>
              <div className="flex gap-2">
                {SURFACES.map((surface) => {
                  const active = draft.surfaces.includes(surface)
                  return (
                    <button
                      key={surface}
                      type="button"
                      disabled={readOnly}
                      onClick={() => toggleSurface(surface)}
                      className={`h-[38px] w-[46px] rounded-[10px] border text-[14px] font-bold ${
                        active
                          ? 'border-deep bg-button text-white'
                          : 'border-border bg-app text-ink'
                      }`}
                    >
                      {surface}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-semibold text-ink">Notes dent {draft.fdi}</label>
              <textarea
                rows={3}
                disabled={readOnly}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="Observations cliniques, matériaux, suite prévue…"
                className="rounded-[12px] border border-border bg-app p-3 text-[14px] text-ink outline-none focus:border-deep disabled:opacity-75"
              />
            </div>

            <div>
              <div className="mb-2 text-[13px] font-semibold text-ink">
                Historique sur la dent {draft.fdi}
              </div>
              {draft.history.length === 0 ? (
                <p className="text-[13px] text-muted">Aucun acte enregistré sur cette dent.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {draft.history.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-[12px] border border-border bg-app p-3 text-[13px]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink">{h.act}</span>
                        <StatusPill tone="neutral">{h.date}</StatusPill>
                      </div>
                      <div className="mt-1 text-[12px] text-muted">{h.practitioner}</div>
                      {h.note && <div className="mt-1 text-[12px] text-ink">{h.note}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </SlideOverDrawer>
    </div>
  )
}
