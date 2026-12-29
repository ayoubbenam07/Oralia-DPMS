import { useState } from 'react'
import { Cake, Check, Send } from 'lucide-react'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_BIRTHDAY_PATIENTS } from '../../data/remindersMockData'
import type { BirthdayPatient } from '../../types/reminders'
import { RemindersTabs } from './RemindersTabs'

export function BirthdaysLoyaltyPage(): React.JSX.Element {
  const [patients, setPatients] = useState<BirthdayPatient[]>(INITIAL_BIRTHDAY_PATIENTS)
  const [notice, setNotice] = useState<string | null>(null)

  function handleSendGreeting(patient: BirthdayPatient): void {
    setPatients((prev) =>
      prev.map((row) => (row.id === patient.id ? { ...row, greetingSent: true } : row))
    )
    setNotice(`Message d’anniversaire préparé pour ${patient.patientName}.`)
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div>
        <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Anniversaires et fidélité
        </h1>
        <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
          Semaine du 21 au 27 novembre 2026 · Aucun envoi automatique.
        </p>
      </div>

      <RemindersTabs />

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-4 rounded-[16px] border border-deep/15 bg-tint px-4 py-3 text-[14px] font-semibold text-deep"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="cursor-pointer text-[13px] font-bold hover:underline"
          >
            Fermer
          </button>
        </div>
      )}

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-[12px] bg-tint text-deep">
            <Cake className="size-4" />
          </div>
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">
            Anniversaires de la semaine
          </h2>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Patient</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Communication</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {patients.map((patient) => (
                <tr key={patient.id}>
                  <td className="py-3.5 pr-4">
                    <div className="font-semibold text-ink">{patient.patientName}</div>
                    <div className="text-[13px] text-muted tabular-nums">{patient.phone}</div>
                  </td>
                  <td className="py-3.5 pr-4 text-ink tabular-nums">{patient.birthDayLabel}</td>
                  <td className="py-3.5 pr-4">
                    {patient.consentRecorded ? (
                      <StatusPill tone="teal">Consentement enregistré</StatusPill>
                    ) : (
                      <StatusPill tone="neutral">Non autorisée</StatusPill>
                    )}
                  </td>
                  <td className="py-3.5 text-right">
                    {!patient.consentRecorded ? (
                      <span className="text-muted">—</span>
                    ) : patient.greetingSent ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-deep">
                        <Check className="size-4" />
                        Message préparé
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendGreeting(patient)}
                        className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-deep hover:underline"
                      >
                        <Send className="size-4" />
                        Envoyer un message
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
