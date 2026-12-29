import { useMemo, useState } from 'react'
import { MessageSquare, Phone, Plus, Search } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_COMMUNICATION_LOG } from '../../data/remindersMockData'
import type { PillTone } from '../../types/clinic'
import type {
  CommunicationChannel,
  CommunicationLogEntry,
  CommunicationResult
} from '../../types/reminders'
import { RemindersTabs } from './RemindersTabs'

const RESULT_META: Record<CommunicationResult, { label: string; tone: PillTone }> = {
  RDV_CONFIRME: { label: 'Rendez-vous confirmé', tone: 'teal' },
  RAPPEL_ENVOYE: { label: 'Rappel envoyé', tone: 'violet' },
  SANS_REPONSE: { label: 'Sans réponse', tone: 'amber' },
  A_RAPPELER: { label: 'À rappeler', tone: 'rose' }
}

const CHANNEL_LABEL: Record<CommunicationChannel, string> = {
  APPEL: 'Appel',
  SMS: 'SMS',
  WHATSAPP: 'WhatsApp'
}

export function CommunicationLogPage(): React.JSX.Element {
  const [entries, setEntries] = useState<CommunicationLogEntry[]>(INITIAL_COMMUNICATION_LOG)
  const [search, setSearch] = useState('')
  const [channelFilter, setChannelFilter] = useState<'ALL' | CommunicationChannel>('ALL')
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [patientName, setPatientName] = useState('')
  const [channel, setChannel] = useState<CommunicationChannel>('APPEL')
  const [result, setResult] = useState<CommunicationResult>('RDV_CONFIRME')
  const [note, setNote] = useState('')

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase()
    return entries.filter((entry) => {
      if (channelFilter !== 'ALL' && entry.channel !== channelFilter) return false
      if (!query) return true
      return (
        entry.patientName.toLowerCase().includes(query) ||
        RESULT_META[entry.result].label.toLowerCase().includes(query) ||
        (entry.note?.toLowerCase().includes(query) ?? false)
      )
    })
  }, [entries, search, channelFilter])

  function handleAddEntry(): void {
    if (!patientName.trim()) return
    const now = new Date()
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const created: CommunicationLogEntry = {
      id: `log-${Date.now()}`,
      patientName: patientName.trim(),
      dateLabel: `25/12/2026 · ${time}`,
      channel,
      result,
      note: note.trim() || undefined
    }
    setEntries((prev) => [created, ...prev])
    setPatientName('')
    setChannel('APPEL')
    setResult('RDV_CONFIRME')
    setNote('')
    setIsAddOpen(false)
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Journal des communications
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Les appels et messages restent consignés au cabinet.
          </p>
        </div>

        <Button type="button" onClick={() => setIsAddOpen(true)}>
          <Plus className="size-4" />
          Consigner un contact
        </Button>
      </div>

      <RemindersTabs />

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">Contacts récents</h2>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un patient…"
                className="h-[38px] w-[220px] rounded-[12px] border border-border bg-app pl-9 pr-3 text-[14px] text-ink outline-none placeholder:text-muted focus:border-deep"
              />
            </div>

            <div className="flex items-center gap-1 rounded-[12px] bg-app p-1">
              {(['ALL', 'APPEL', 'SMS', 'WHATSAPP'] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannelFilter(ch)}
                  className={[
                    'cursor-pointer rounded-[9px] px-3 py-1.5 text-[13px] font-semibold transition-colors',
                    channelFilter === ch
                      ? 'bg-card text-deep shadow-xs'
                      : 'text-muted hover:text-ink'
                  ].join(' ')}
                >
                  {ch === 'ALL' ? 'Tous' : CHANNEL_LABEL[ch]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Patient</th>
                <th className="py-3 pr-4">Date et heure</th>
                <th className="py-3 pr-4">Canal</th>
                <th className="py-3">Résultat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[14px] text-muted">
                    Aucune communication trouvée.
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => {
                  const meta = RESULT_META[entry.result]
                  return (
                    <tr key={entry.id}>
                      <td className="py-3.5 pr-4">
                        <div className="font-semibold text-ink">{entry.patientName}</div>
                        {entry.note && <div className="text-[13px] text-muted">{entry.note}</div>}
                      </td>
                      <td className="py-3.5 pr-4 text-ink tabular-nums">{entry.dateLabel}</td>
                      <td className="py-3.5 pr-4">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                          {entry.channel === 'APPEL' ? (
                            <Phone className="size-4 text-deep" />
                          ) : (
                            <MessageSquare className="size-4 text-deep" />
                          )}
                          {CHANNEL_LABEL[entry.channel]}
                        </span>
                      </td>
                      <td className="py-3.5">
                        <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ModalDialog open={isAddOpen} onClose={() => setIsAddOpen(false)}>
        <div className="p-6">
          <h3 className="text-[20px] font-bold leading-[28px] text-ink">Consigner un contact</h3>
          <p className="mt-1 text-[14px] text-muted">
            Enregistrez manuellement un appel ou un message échangé avec un patient.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink">Patient</label>
              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Nom du patient"
                className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">Canal</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as CommunicationChannel)}
                  className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
                >
                  <option value="APPEL">Appel</option>
                  <option value="SMS">SMS</option>
                  <option value="WHATSAPP">WhatsApp</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">Résultat</label>
                <select
                  value={result}
                  onChange={(e) => setResult(e.target.value as CommunicationResult)}
                  className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
                >
                  <option value="RDV_CONFIRME">Rendez-vous confirmé</option>
                  <option value="RAPPEL_ENVOYE">Rappel envoyé</option>
                  <option value="SANS_REPONSE">Sans réponse</option>
                  <option value="A_RAPPELER">À rappeler</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink">
                Note (optionnel)
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Ex. Rappel prévu en fin d’après-midi."
                className="w-full rounded-[12px] border border-border bg-app p-3 text-[14px] text-ink outline-none focus:border-deep"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsAddOpen(false)}>
              Annuler
            </Button>
            <Button type="button" onClick={handleAddEntry}>
              Enregistrer
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  )
}
