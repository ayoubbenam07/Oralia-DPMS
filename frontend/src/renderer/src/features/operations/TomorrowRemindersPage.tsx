import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../../components/Button'
import { StatusPill } from '../../components/StatusPill'
import { useClinicStore } from '../../hooks/useClinicStore'
import { RemindersTabs } from '../reminders/RemindersTabs'

export function TomorrowRemindersPage(): React.JSX.Element {
  const { tomorrowReminders, updateReminderStatus } = useClinicStore()
  const navigate = useNavigate()

  const noResponseCount = tomorrowReminders.filter((r) => r.status === 'NO_RESPONSE').length

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Rappels de demain
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Jeudi 26 novembre 2026 · Confirmez les rendez-vous déjà fixés.
          </p>
          <div className="mt-3">
            <StatusPill tone="amber">{noResponseCount} sans réponse</StatusPill>
          </div>
        </div>

        <Button type="button" variant="secondary" onClick={() => navigate('/dashboard')}>
          <ArrowLeft className="size-4" />
          Vue d’ensemble
        </Button>
      </div>

      <RemindersTabs />

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <h2 className="text-[20px] font-bold leading-[28px] text-ink">Rendez-vous de jeudi</h2>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Patient</th>
                <th className="py-3 pr-4">Heure</th>
                <th className="py-3 pr-4">Statut</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {tomorrowReminders.map((row) => (
                <tr key={row.id}>
                  <td className="py-3.5 pr-4 font-semibold text-ink">{row.patientName}</td>
                  <td className="py-3.5 pr-4 text-ink tabular-nums">{row.time}</td>
                  <td className="py-3.5 pr-4">
                    <span
                      className={
                        row.status === 'NO_RESPONSE'
                          ? 'font-semibold text-amber-text'
                          : 'font-medium text-muted'
                      }
                    >
                      {row.status === 'CONFIRMED'
                        ? 'Confirmé'
                        : row.status === 'REMINDER_SENT'
                          ? 'Rappel envoyé'
                          : 'Sans réponse'}
                    </span>
                  </td>
                  <td className="py-3.5 text-right">
                    {row.status === 'CONFIRMED' ? (
                      <span className="text-muted">—</span>
                    ) : row.status === 'REMINDER_SENT' ? (
                      <button
                        type="button"
                        onClick={() => updateReminderStatus(row.id, 'CONFIRMED')}
                        className="cursor-pointer font-bold text-deep hover:underline"
                      >
                        Appeler
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateReminderStatus(row.id, 'REMINDER_SENT')}
                        className="cursor-pointer font-bold text-deep hover:underline"
                      >
                        Envoyer un rappel
                      </button>
                    )}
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
