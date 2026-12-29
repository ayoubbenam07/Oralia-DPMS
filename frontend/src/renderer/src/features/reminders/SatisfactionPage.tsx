import { SmilePlus, Star } from 'lucide-react'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_SATISFACTION_FEEDBACK, SATISFACTION_SUMMARY } from '../../data/remindersMockData'
import { RemindersTabs } from './RemindersTabs'

export function SatisfactionPage(): React.JSX.Element {
  const npsPercent = Math.min(100, Math.max(0, ((SATISFACTION_SUMMARY.npsScore + 100) / 200) * 100))

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div>
        <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Satisfaction des patients
        </h1>
        <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
          Derniers retours sur l’accueil et la séance au cabinet.
        </p>
      </div>

      <RemindersTabs />

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-[12px] bg-tint text-deep">
              <SmilePlus className="size-5" />
            </div>
            <div>
              <h2 className="text-[18px] font-bold text-ink">Indice de recommandation</h2>
              <p className="text-[14px] text-muted">
                {SATISFACTION_SUMMARY.responsesCount} réponses sur{' '}
                {SATISFACTION_SUMMARY.periodLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[40px] font-bold leading-[44px] tracking-[-0.02em] text-ink tabular-nums">
              +{SATISFACTION_SUMMARY.npsScore}
            </span>
            <StatusPill tone="teal">Très positif</StatusPill>
          </div>
        </div>

        <div className="mt-6">
          <div className="h-3 w-full overflow-hidden rounded-full bg-app">
            <div
              className="h-full rounded-full bg-button transition-all"
              style={{ width: `${npsPercent}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[13px] font-semibold text-muted tabular-nums">
            <span>−100</span>
            <span>0</span>
            <span>+100</span>
          </div>
        </div>
      </section>

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <h2 className="text-[20px] font-bold leading-[28px] text-ink">Retours récents</h2>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Commentaire</th>
                <th className="py-3 pr-4">Thème</th>
                <th className="py-3 text-right">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {INITIAL_SATISFACTION_FEEDBACK.map((item) => (
                <tr key={item.id}>
                  <td className="py-3.5 pr-4 whitespace-nowrap text-ink tabular-nums">
                    {item.dateLabel}
                  </td>
                  <td className="py-3.5 pr-4 font-medium text-ink">{item.comment}</td>
                  <td className="py-3.5 pr-4">
                    {item.tag ? <StatusPill tone="teal">{item.tag}</StatusPill> : '—'}
                  </td>
                  <td className="py-3.5 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 font-bold text-ink tabular-nums">
                      <Star className="size-4 fill-amber-text text-amber-text" />
                      {item.score}/10
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
