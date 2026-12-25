import { useState } from 'react'
import { Megaphone, Plus, Send, ShieldCheck } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_CAMPAIGNS } from '../../data/remindersMockData'
import type { TargetedCampaign } from '../../types/reminders'
import { RemindersTabs } from './RemindersTabs'

export function CampaignsPage(): React.JSX.Element {
  const [campaigns, setCampaigns] = useState<TargetedCampaign[]>(INITIAL_CAMPAIGNS)
  const [confirmCampaign, setConfirmCampaign] = useState<TargetedCampaign | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [audienceCount, setAudienceCount] = useState('12')
  const [channel, setChannel] = useState<'SMS' | 'WHATSAPP'>('SMS')
  const [messagePreview, setMessagePreview] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  function handleSendCampaign(): void {
    if (!confirmCampaign) return
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === confirmCampaign.id ? { ...c, status: 'SENT', sentAt: '25/12/2026' } : c
      )
    )
    setNotice(
      `Campagne « ${confirmCampaign.title} » préparée pour envoi manuel à ${confirmCampaign.eligibleCount} patients.`
    )
    setConfirmCampaign(null)
  }

  function handleCreateCampaign(): void {
    if (!title.trim() || !messagePreview.trim()) return
    const count = Math.max(1, Number.parseInt(audienceCount, 10) || 1)
    const created: TargetedCampaign = {
      id: `camp-${Date.now()}`,
      title: title.trim(),
      audienceLabel: `${count} patients avec consentement enregistré`,
      eligibleCount: count,
      channel,
      messagePreview: messagePreview.trim(),
      status: 'READY',
      createdAt: '25/12/2026'
    }
    setCampaigns((prev) => [created, ...prev])
    setTitle('')
    setAudienceCount('12')
    setChannel('SMS')
    setMessagePreview('')
    setIsCreateOpen(false)
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Campagnes ciblées
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Préparez une communication, puis choisissez manuellement de l’envoyer.
          </p>
        </div>

        <Button type="button" onClick={() => setIsCreateOpen(true)}>
          <Plus className="size-4" />
          Nouvelle campagne
        </Button>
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

      <div className="grid grid-cols-1 gap-5">
        {campaigns.map((campaign) => (
          <section
            key={campaign.id}
            className="flex flex-col gap-4 rounded-[24px] bg-card p-6 shadow-soft"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex size-9 items-center justify-center rounded-[12px] bg-tint text-deep">
                    <Megaphone className="size-4" />
                  </div>
                  <h2 className="text-[20px] font-bold leading-[28px] text-ink">
                    {campaign.title}
                  </h2>
                  <StatusPill
                    tone={
                      campaign.status === 'SENT'
                        ? 'teal'
                        : campaign.status === 'READY'
                          ? 'amber'
                          : 'neutral'
                    }
                  >
                    {campaign.status === 'SENT'
                      ? `Envoyée le ${campaign.sentAt}`
                      : campaign.status === 'READY'
                        ? 'Prête à envoyer'
                        : 'Brouillon'}
                  </StatusPill>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[14px] text-muted">
                  <span className="inline-flex items-center gap-1.5 font-medium text-deep">
                    <ShieldCheck className="size-4" />
                    {campaign.audienceLabel}
                  </span>
                  <span>· Canal : {campaign.channel}</span>
                  <span>· Créée le {campaign.createdAt}</span>
                </div>
              </div>

              {campaign.status !== 'SENT' && (
                <Button type="button" onClick={() => setConfirmCampaign(campaign)}>
                  <Send className="size-4" />
                  Envoyer manuellement
                </Button>
              )}
            </div>

            <div className="rounded-[16px] border border-border bg-app p-4 text-[14px] leading-[22px] text-ink">
              {campaign.messagePreview}
            </div>
          </section>
        ))}
      </div>

      <ModalDialog open={confirmCampaign !== null} onClose={() => setConfirmCampaign(null)}>
        {confirmCampaign && (
          <div className="p-6">
            <h3 className="text-[20px] font-bold leading-[28px] text-ink">
              Confirmer l’envoi manuel
            </h3>
            <p className="mt-1 text-[14px] text-muted">
              Seuls les patients ayant un consentement enregistré recevront ce message.
            </p>

            <div className="mt-5 space-y-3 text-[14px]">
              <div className="font-semibold text-ink">{confirmCampaign.title}</div>
              <div className="text-muted">
                Audience : {confirmCampaign.audienceLabel} ({confirmCampaign.channel})
              </div>
              <div className="rounded-[14px] bg-app p-3 text-ink">
                {confirmCampaign.messagePreview}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setConfirmCampaign(null)}>
                Annuler
              </Button>
              <Button type="button" onClick={handleSendCampaign}>
                <Send className="size-4" />
                Confirmer l’envoi
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>

      <ModalDialog open={isCreateOpen} onClose={() => setIsCreateOpen(false)}>
        <div className="p-6">
          <h3 className="text-[20px] font-bold leading-[28px] text-ink">
            Nouvelle campagne ciblée
          </h3>
          <p className="mt-1 text-[14px] text-muted">
            L’envoi reste toujours manuel après validation du dentiste.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink">
                Titre de la campagne
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Contrôle annuel des patients suivis"
                className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">
                  Patients éligibles
                </label>
                <input
                  type="number"
                  min={1}
                  value={audienceCount}
                  onChange={(e) => setAudienceCount(e.target.value)}
                  className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">Canal</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as 'SMS' | 'WHATSAPP')}
                  className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
                >
                  <option value="SMS">SMS</option>
                  <option value="WHATSAPP">WhatsApp</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink">
                Aperçu du message
              </label>
              <textarea
                value={messagePreview}
                onChange={(e) => setMessagePreview(e.target.value)}
                rows={4}
                placeholder="Bonjour {prenom}, ..."
                className="w-full rounded-[12px] border border-border bg-app p-3 text-[14px] text-ink outline-none focus:border-deep"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
              Annuler
            </Button>
            <Button type="button" onClick={handleCreateCampaign}>
              Préparer la campagne
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  )
}
