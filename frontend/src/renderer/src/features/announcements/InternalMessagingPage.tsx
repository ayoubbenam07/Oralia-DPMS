import { useState } from 'react'
import { MessageSquare, Send } from 'lucide-react'
import { Button } from '../../components/Button'
import { INITIAL_INTERNAL_MESSAGES } from '../../data/announcementsMockData'
import { useAuth } from '../../hooks/useAuth'
import type { InternalMessage } from '../../types/announcements'
import { TeamTabs } from './TeamTabs'

export function InternalMessagingPage(): React.JSX.Element {
  const { user } = useAuth()
  const [messages, setMessages] = useState<InternalMessage[]>(INITIAL_INTERNAL_MESSAGES)
  const [draft, setDraft] = useState('')

  function handleSend(e: React.FormEvent): void {
    e.preventDefault()
    if (!draft.trim()) return
    const now = new Date()
    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const created: InternalMessage = {
      id: `msg-${Date.now()}`,
      timeLabel,
      senderName: user?.fullName ?? 'Membre de l’équipe',
      senderRoleLabel: user?.role ?? 'Équipe',
      message: draft.trim()
    }
    setMessages((prev) => [created, ...prev])
    setDraft('')
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div>
        <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Messagerie interne
        </h1>
        <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
          Les derniers échanges de l’équipe au cabinet.
        </p>
      </div>

      <TeamTabs />

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-[12px] bg-tint text-deep">
            <MessageSquare className="size-4" />
          </div>
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">Derniers échanges</h2>
        </div>

        <form onSubmit={handleSend} className="mt-4 flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Écrire un message court à l’équipe…"
            className="h-[42px] min-w-[240px] flex-1 rounded-[12px] border border-border bg-app px-4 text-[14px] text-ink outline-none placeholder:text-muted focus:border-deep"
          />
          <Button type="submit" disabled={!draft.trim()}>
            <Send className="size-4" />
            Envoyer
          </Button>
        </form>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Heure</th>
                <th className="py-3 pr-4">De</th>
                <th className="py-3">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {messages.map((msg) => (
                <tr key={msg.id}>
                  <td className="py-3.5 pr-4 whitespace-nowrap font-semibold text-ink tabular-nums">
                    {msg.timeLabel}
                  </td>
                  <td className="py-3.5 pr-4 whitespace-nowrap font-semibold text-ink">
                    {msg.senderName}
                  </td>
                  <td className="py-3.5 text-ink">{msg.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
