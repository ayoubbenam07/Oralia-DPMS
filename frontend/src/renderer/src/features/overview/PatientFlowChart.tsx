import { useState } from 'react'
import { PATIENT_FLOW_DAILY } from '../../data/clinicMockData'

export function PatientFlowChart(): React.JSX.Element {
  const [selectedDay, setSelectedDay] = useState<string>('Mer.')
  const activeItem =
    PATIENT_FLOW_DAILY.find((item) => item.day === selectedDay) ?? PATIENT_FLOW_DAILY[3]

  const maxPatients = 26

  return (
    <section className="relative flex flex-col justify-between rounded-[24px] bg-card p-6 shadow-soft">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">Flux patients par jour</h2>
          <p className="text-[13px] font-medium leading-[18px] text-muted">
            Fréquentation moyenne · patients
          </p>
        </div>

        <span className="inline-flex items-center rounded-full bg-tint px-2.5 py-1 text-[13px] font-semibold leading-[18px] text-deep">
          {activeItem.patients} patients
        </span>
      </div>

      <div className="mt-5 flex items-end gap-3">
        <div className="flex h-[132px] flex-col justify-between pb-6 text-right text-[13px] leading-[18px] text-muted">
          <span>24</span>
          <span>0</span>
        </div>

        <div className="relative grid flex-1 grid-cols-5 items-end gap-3 border-b border-border pb-2">
          {/* Subtle background horizontal grid lines */}
          <div className="pointer-events-none absolute inset-x-0 top-1 h-px bg-border" />
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-border" />

          {PATIENT_FLOW_DAILY.map((bar) => {
            const isSelected = bar.day === selectedDay
            const heightPct = Math.round((bar.patients / maxPatients) * 100)
            return (
              <button
                key={bar.day}
                type="button"
                onClick={() => setSelectedDay(bar.day)}
                onMouseEnter={() => setSelectedDay(bar.day)}
                className="group flex cursor-pointer flex-col items-center gap-2 focus:outline-none"
              >
                <div className="relative flex h-[126px] w-[29px] items-end overflow-hidden rounded-full bg-tint">
                  <div
                    className={[
                      'w-full rounded-full transition-all duration-200',
                      isSelected ? 'bg-action' : 'bg-mint group-hover:bg-teal/60'
                    ].join(' ')}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span
                  className={[
                    'text-[13px] leading-[18px]',
                    isSelected ? 'font-bold text-deep' : 'font-medium text-muted'
                  ].join(' ')}
                >
                  {bar.day}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
