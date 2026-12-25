import { useState } from 'react'
import { Copy, Eye, MessageSquareText, Pencil, Plus } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_MESSAGE_TEMPLATES } from '../../data/remindersMockData'
import type { MessageTemplate } from '../../types/reminders'
import { RemindersTabs } from './RemindersTabs'

export function MessageTemplatesPage(): React.JSX.Element {
  const [templates, setTemplates] = useState<MessageTemplate[]>(INITIAL_MESSAGE_TEMPLATES)
  const [previewTemplate, setPreviewTemplate] = useState<MessageTemplate | null>(null)
  const [editingBody, setEditingBody] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newUsage, setNewUsage] = useState('')
  const [newChannel, setNewChannel] = useState<MessageTemplate['channel']>('SMS')
  const [newBody, setNewBody] = useState('')
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null)

  function openPreview(template: MessageTemplate): void {
    setPreviewTemplate(template)
    setEditingBody(template.body)
    setIsEditing(false)
  }

  function handleSaveEdit(): void {
    if (!previewTemplate) return
    setTemplates((prev) =>
      prev.map((item) =>
        item.id === previewTemplate.id
          ? { ...item, body: editingBody.trim(), updatedAt: '25/12/2026' }
          : item
      )
    )
    setPreviewTemplate({ ...previewTemplate, body: editingBody.trim(), updatedAt: '25/12/2026' })
    setIsEditing(false)
  }

  function handleCreateTemplate(): void {
    if (!newName.trim() || !newBody.trim()) return
    const created: MessageTemplate = {
      id: `tpl-${Date.now()}`,
      name: newName.trim(),
      usage: newUsage.trim() || 'Usage personnalisé',
      channel: newChannel,
      body: newBody.trim(),
      updatedAt: '25/12/2026'
    }
    setTemplates((prev) => [created, ...prev])
    setNewName('')
    setNewUsage('')
    setNewChannel('SMS')
    setNewBody('')
    setIsCreateOpen(false)
  }

  function handleCopy(text: string): void {
    navigator.clipboard?.writeText(text).catch(() => {})
    setCopiedNotice('Modèle copié dans le presse-papiers.')
    window.setTimeout(() => setCopiedNotice(null), 2500)
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Modèles de messages
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Gagnez du temps sans envoyer de message automatiquement.
          </p>
        </div>

        <Button type="button" onClick={() => setIsCreateOpen(true)}>
          <Plus className="size-4" />
          Nouveau modèle
        </Button>
      </div>

      <RemindersTabs />

      {copiedNotice && (
        <div
          role="status"
          className="rounded-[16px] border border-deep/15 bg-tint px-4 py-3 text-[14px] font-semibold text-deep"
        >
          {copiedNotice}
        </div>
      )}

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">Modèles disponibles</h2>
          <StatusPill tone="neutral">{templates.length} modèles</StatusPill>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Modèle</th>
                <th className="py-3 pr-4">Usage</th>
                <th className="py-3 pr-4">Canal</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {templates.map((template) => (
                <tr key={template.id}>
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-2.5 font-semibold text-ink">
                      <MessageSquareText className="size-4 text-deep" />
                      {template.name}
                    </div>
                  </td>
                  <td className="py-3.5 pr-4 text-muted">{template.usage}</td>
                  <td className="py-3.5 pr-4">
                    <StatusPill tone={template.channel === 'SMS' ? 'teal' : 'violet'}>
                      {template.channel}
                    </StatusPill>
                  </td>
                  <td className="py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => openPreview(template)}
                      className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-deep hover:underline"
                    >
                      <Eye className="size-4" />
                      Aperçu
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ModalDialog open={previewTemplate !== null} onClose={() => setPreviewTemplate(null)}>
        {previewTemplate && (
          <div className="p-6">
            <h3 className="text-[20px] font-bold leading-[28px] text-ink">
              {previewTemplate.name}
            </h3>
            <p className="mt-1 text-[14px] text-muted">
              {previewTemplate.usage} · Mis à jour le {previewTemplate.updatedAt}
            </p>

            <div className="mt-5 space-y-3">
              <div className="flex items-center gap-2">
                <StatusPill tone="teal">{previewTemplate.channel}</StatusPill>
                <span className="text-[12px] text-muted">
                  Variables disponibles : {'{prenom}'}, {'{date}'}, {'{heure}'}
                </span>
              </div>

              {isEditing ? (
                <textarea
                  value={editingBody}
                  onChange={(e) => setEditingBody(e.target.value)}
                  rows={5}
                  className="w-full rounded-[14px] border border-border bg-app p-3 text-[14px] leading-[21px] text-ink outline-none focus:border-deep"
                />
              ) : (
                <div className="rounded-[14px] border border-border bg-app p-4 text-[14px] leading-[22px] text-ink">
                  {previewTemplate.body}
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => handleCopy(isEditing ? editingBody : previewTemplate.body)}
              >
                <Copy className="size-4" />
                Copier
              </Button>
              {isEditing ? (
                <Button type="button" onClick={handleSaveEdit}>
                  Enregistrer
                </Button>
              ) : (
                <Button type="button" onClick={() => setIsEditing(true)}>
                  <Pencil className="size-4" />
                  Modifier
                </Button>
              )}
            </div>
          </div>
        )}
      </ModalDialog>

      <ModalDialog open={isCreateOpen} onClose={() => setIsCreateOpen(false)}>
        <div className="p-6">
          <h3 className="text-[20px] font-bold leading-[28px] text-ink">
            Nouveau modèle de message
          </h3>
          <p className="mt-1 text-[14px] text-muted">
            Les messages ne sont jamais envoyés automatiquement sans validation.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink">Nom</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex. Contrôle post-opératoire"
                className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">Usage</label>
                <input
                  type="text"
                  value={newUsage}
                  onChange={(e) => setNewUsage(e.target.value)}
                  placeholder="Ex. 48h après chirurgie"
                  className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">Canal</label>
                <select
                  value={newChannel}
                  onChange={(e) => setNewChannel(e.target.value as MessageTemplate['channel'])}
                  className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
                >
                  <option value="SMS">SMS</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="APPEL">Appel</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink">Message</label>
              <textarea
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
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
            <Button type="button" onClick={handleCreateTemplate}>
              Créer le modèle
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  )
}
