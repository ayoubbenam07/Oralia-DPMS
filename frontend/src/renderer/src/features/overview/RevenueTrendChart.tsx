import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { REVENUE_MONTHLY_SERIES } from '../../data/clinicMockData'

type YearKey = keyof typeof REVENUE_MONTHLY_SERIES

function formatDzd(value: number): string {
  return `${value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DA`
}

export function RevenueTrendChart(): React.JSX.Element {
  const [year, setYear] = useState<YearKey>('2026')
  const [activeIndex, setActiveIndex] = useState<number>(9) // Octobre default

  const points = REVENUE_MONTHLY_SERIES[year]
  const width = 562
  const height = 147
  const maxVal = 1200000

  const coords = useMemo(
    () =>
      points.map((pt, idx) => {
        const x = (idx / (points.length - 1)) * width
        const y = height - (pt.amount / maxVal) * (height - 12) - 4
        return { ...pt, x, y }
      }),
    [points]
  )

  const linePath = useMemo(() => {
    if (coords.length === 0) return ''
    let d = `M ${coords[0].x} ${coords[0].y}`
    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i]
      const next = coords[i + 1]
      const cx = (curr.x + next.x) / 2
      d += ` C ${cx} ${curr.y}, ${cx} ${next.y}, ${next.x} ${next.y}`
    }
    return d
  }, [coords])

  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`
  const activePoint = coords[activeIndex] ?? coords[9]

  const tooltipLeftPct = Math.min(Math.max((activePoint.x / width) * 100 - 24, 4), 68)

  return (
    <section className="relative flex flex-col justify-between rounded-[24px] bg-card p-6 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">Tendance des recettes</h2>
          <p className="text-[13px] font-medium leading-[18px] text-muted">
            Encaissements mensuels · DA
          </p>
        </div>

        <div className="relative">
          <select
            aria-label="Année"
            value={year}
            onChange={(e) => setYear(e.target.value as YearKey)}
            className="cursor-pointer appearance-none rounded-full bg-app py-1 pr-7 pl-3 text-[13px] font-semibold leading-[18px] text-muted outline-none transition hover:text-ink"
          >
            <option value="2026">2026</option>
            <option value="2025">2025</option>
          </select>
          <ChevronDown className="pointer-events-none absolute top-1.5 right-2 size-3.5 text-muted" />
        </div>
      </div>

      <div className="relative mt-4 flex items-stretch gap-3">
        {/* Y-Axis Labels */}
        <div className="flex h-[152px] flex-col justify-between text-right text-[13px] leading-[18px] text-muted">
          <span>1,2 M</span>
          <span>900 k</span>
          <span>600 k</span>
          <span>300 k</span>
          <span>0</span>
        </div>

        {/* SVG Chart Area */}
        <div className="relative min-w-0 flex-1">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-[152px] w-full overflow-visible"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="revenueAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = ratio * (height - 4) + 2
              return (
                <line
                  key={ratio}
                  x1={0}
                  y1={y}
                  x2={width}
                  y2={y}
                  stroke="#eaf1f1"
                  strokeWidth={1}
                />
              )
            })}

            <path d={areaPath} fill="url(#revenueAreaGrad)" />
            <path d={linePath} fill="none" stroke="#0d9488" strokeWidth={2.5} />

            {/* Vertical dashed guide */}
            <line
              x1={activePoint.x}
              y1={activePoint.y}
              x2={activePoint.x}
              y2={height}
              stroke="#14b8a6"
              strokeDasharray="3 3"
              strokeWidth={1.5}
            />

            {/* Active marker */}
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r={6}
              fill="#ffffff"
              stroke="#0d9488"
              strokeWidth={2.5}
            />
            <circle cx={activePoint.x} cy={activePoint.y} r={2.5} fill="#0d9488" />

            {/* Invisible interactive hit targets */}
            {coords.map((pt, idx) => (
              <circle
                key={pt.month}
                cx={pt.x}
                cy={pt.y}
                r={18}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
              />
            ))}
          </svg>

          {/* Floating Tooltip */}
          <div
            className="pointer-events-none absolute top-1 rounded-[10px] border border-border bg-card px-3 py-1.5 shadow-soft transition-all"
            style={{ left: `${tooltipLeftPct}%` }}
          >
            <div className="text-[12px] font-medium leading-[16px] text-muted">
              {'fullLabel' in activePoint && activePoint.fullLabel
                ? activePoint.fullLabel
                : `${activePoint.month} ${year}`}
            </div>
            <div className="text-[14px] font-bold leading-[20px] text-ink">
              {formatDzd(activePoint.amount)}
            </div>
          </div>

          {/* X-Axis Labels */}
          <div className="mt-2 flex justify-between text-[13px] leading-[18px] text-muted">
            <span>Janv.</span>
            <span>Mars</span>
            <span>Mai</span>
            <span>Juil.</span>
            <span>Sept.</span>
            <span>Nov.</span>
          </div>
        </div>
      </div>
    </section>
  )
}
