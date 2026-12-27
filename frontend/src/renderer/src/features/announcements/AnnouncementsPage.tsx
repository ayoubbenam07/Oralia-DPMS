import { useState } from 'react'
import { CalendarOff, Megaphone, Pin, Plus } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_ANNOUNCEMENTS, LEAVE_SUMMARY } from '../../data/announcementsMockData'
import { useAuth } from '../../hooks/useAuth'
import type { AnnouncementType, ClinicAnnouncement } from '../../types/announcements'
import { AnnouncementsTabs } from './AnnouncementsTabs'

const TYPE_OPTIONS: Array<{ value: AnnouncementType; label: string }> = [
  { value: 'CLOSURE', label: 'Fermeture exceptionnelle' },
  { value: 'HOURS', label: 'Horaires adaptés' },
  { value: 'HEALTH_TIP', label: 'Conseil santé' },
  { value: 'INFO', label: 'Information' }
]

export function AnnouncementsPage(): React.JSX.Element {
  const { user } = useAuth()
  const canCreate = user?.role === 'DENTIST' || user?.role === 'INFORMATICIENNE'

  const [announcements, setAnnouncements] = useState<ClinicAnnouncement[]>(INITIAL_ANNOUNCEMENTS)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [type, setType] = useState<AnnouncementType>('CLOSURE')
  const [title, setTitle] = useState('Fermeture exceptionnelle')
  const [periodLabel, setPeriodLabel] = useState('30/11–03/12/2026')
  const [resumeLabel, setResumeLabel] = useState('Samedi 05/12 à 08:00')
  const [message, setMessage] = useState('Le cabinet sera exceptionnellement fermé.')
  const [blocksAgenda, setBlocksAgenda] = useState(true)
  const [notice, setNotice] = useState<string | null>(null)

  function handleTypeChange(nextType: AnnouncementType): void {
    setType(nextType)
    const option = TYPE_OPTIONS.find((item) => item.value === nextType)
    if (option) setTitle(option.label)
    setBlocksAgenda(nextType === 'CLOSURE')
  }

  function handlePublish(): void {
    if (!title.trim() || !periodLabel.trim() || !message.trim()) return
    const created: ClinicAnnouncement = {
      id: `ann-${Date.now()}`,
      title: title.trim(),
      type,
      periodLabel: periodLabel.trim(),
      resumeLabel: resumeLabel.trim() || undefined,
      message: message.trim(),
      distributionLabel: blocksAgenda
        ? 'Épinglée · bloque l’agenda'
        : type === 'HEALTH_TIP'
          ? 'Conseil santé'
          : 'Publiée',
      blocksAgenda,
      pinned: blocksAgenda,
      createdAt: '27/12/2026'
    }
    setAnnouncements((prev) => [created, ...prev])
    setIsCreateOpen(false)
    setNotice(`Annonce « ${created.title} » ajoutée.`)
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Annonces et congés
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Congés utilisés : {LEAVE_SUMMARY.usedWeeks} semaines / {LEAVE_SUMMARY.totalWeeks} ·
            Restant : {LEAVE_SUMMARY.remainingWeeks}.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatusPill tone="amber">{LEAVE_SUMMARY.remainingWeeks} semaine restante</StatusPill>
            <StatusPill tone="teal">{announcements.length} annonces</StatusPill>
          </div>
        </div>

        {canCreate && (
          <Button type="button" onClick={() => setIsCreateOpen(true)}>
            <Plus className="size-4" />
            Nouvelle annonce
          </Button>
        )}
      </div>

      <AnnouncementsTabs />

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
            <Megaphone className="size-4" />
          </div>
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">Annonces du cabinet</h2>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Annonce</th>
                <th className="py-3 pr-4">Période</th>
                <th className="py-3">Diffusion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {announcements.map((item) => (
                <tr key={item.id}>
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-2 font-semibold text-ink">
                      {item.pinned && <Pin className="size-4 text-deep" />}
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-[13px] text-muted">{item.message}</div>
                  </td>
                  <td className="py-3.5 pr-4 text-ink tabular-nums">
                    <div>{item.periodLabel}</div>
                    {item.resumeLabel && (
                      <div className="text-[13px] text-muted">Reprise : {item.resumeLabel}</div>
                    )}
                  </td>
                  <td className="py-3.5">
                    <StatusPill
                      tone={
                        item.blocksAgenda ? 'amber' : item.type === 'HEALTH_TIP' ? 'violet' : 'teal'
                      }
                    >
                      {item.distributionLabel}
                    </StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ModalDialog open={isCreateOpen} onClose={() => setIsCreateOpen(false)}>
        <div className="p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-[12px] bg-tint text-deep">
              <CalendarOff className="size-4" />
            </div>
            <div>
              <h3 className="text-[20px] font-bold leading-[28px] text-ink">Nouvelle annonce</h3>
              <p className="text-[14px] text-muted">
                Vérifiez les rendez-vous touchés avant la diffusion.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink">Type</label>
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as AnnouncementType)}
                className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
              >
                {TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink">Titre</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">Période</label>
                <input
                  type="text"
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">Reprise</label>
                <input
                  type="text"
                  value={resumeLabel}
                  onChange={(e) => setResumeLabel(e.target.value)}
                  className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink">Message</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                className="w-full rounded-[12px] border border-border bg-app p-3 text-[14px] text-ink outline-none focus:border-deep"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-[14px] bg-app px-4 py-3">
              <div>
                <div className="text-[14px] font-semibold text-ink">Bloque l’agenda</div>
                <div className="text-[12px] text-muted">
                  Empêche la prise de rendez-vous sur cette période.
                </div>
              </div>
              <input
                type="checkbox"
                checked={blocksAgenda}
                onChange={(e) => setBlocksAgenda(e.target.checked)}
                className="size-4 accent-deep"
              />
            </label>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
              Annuler
            </Button>
            <Button type="button" onClick={handlePublish}>
              Publier l’annonce
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  )
}
