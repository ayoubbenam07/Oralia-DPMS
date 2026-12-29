import { useState } from 'react'
import { BookOpen, Eye, Plus } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_HEALTH_CONTENTS } from '../../data/announcementsMockData'
import type { HealthContentItem, HealthContentType } from '../../types/announcements'
import { AnnouncementsTabs } from './AnnouncementsTabs'

export function HealthTipsFaqPage(): React.JSX.Element {
  const [items, setItems] = useState<HealthContentItem[]>(INITIAL_HEALTH_CONTENTS)
  const [selected, setSelected] = useState<HealthContentItem | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newType, setNewType] = useState<HealthContentType>('HEALTH_TIP')
  const [newTheme, setNewTheme] = useState('')
  const [newBody, setNewBody] = useState('')

  function togglePublish(id: string): void {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, published: !item.published } : item))
    )
    setSelected((prev) => (prev && prev.id === id ? { ...prev, published: !prev.published } : prev))
  }

  function handleCreate(): void {
    if (!newTitle.trim() || !newBody.trim()) return
    const created: HealthContentItem = {
      id: `hc-${Date.now()}`,
      title: newTitle.trim(),
      type: newType,
      theme: newTheme.trim() || 'Information',
      body: newBody.trim(),
      published: false
    }
    setItems((prev) => [created, ...prev])
    setNewTitle('')
    setNewType('HEALTH_TIP')
    setNewTheme('')
    setNewBody('')
    setIsCreateOpen(false)
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Conseils santé et FAQ
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Des réponses courtes à publier quand elles sont utiles.
          </p>
        </div>

        <Button type="button" onClick={() => setIsCreateOpen(true)}>
          <Plus className="size-4" />
          Nouveau contenu
        </Button>
      </div>

      <AnnouncementsTabs />

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-[12px] bg-tint text-deep">
            <BookOpen className="size-4" />
          </div>
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">
            Bibliothèque de contenus
          </h2>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Titre</th>
                <th className="py-3 pr-4">Type</th>
                <th className="py-3 pr-4">Thème</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3.5 pr-4 font-semibold text-ink">{item.title}</td>
                  <td className="py-3.5 pr-4">
                    <StatusPill
                      tone={item.published ? 'teal' : item.type === 'FAQ' ? 'violet' : 'neutral'}
                    >
                      {item.type === 'HEALTH_TIP'
                        ? item.published
                          ? 'Conseil santé · publié'
                          : 'Conseil santé'
                        : item.published
                          ? 'FAQ · publiée'
                          : 'FAQ'}
                    </StatusPill>
                  </td>
                  <td className="py-3.5 pr-4 text-muted">{item.theme}</td>
                  <td className="py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-deep hover:underline"
                    >
                      <Eye className="size-4" />
                      Lire
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ModalDialog open={selected !== null} onClose={() => setSelected(null)}>
        {selected && (
          <div className="p-6">
            <h3 className="text-[20px] font-bold leading-[28px] text-ink">{selected.title}</h3>
            <p className="mt-1 text-[14px] text-muted">
              {selected.type === 'HEALTH_TIP' ? 'Conseil santé' : 'FAQ'} · {selected.theme}
            </p>
            <div className="mt-5 rounded-[14px] border border-border bg-app p-4 text-[14px] leading-[22px] text-ink">
              {selected.body}
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setSelected(null)}>
                Fermer
              </Button>
              <Button type="button" onClick={() => togglePublish(selected.id)}>
                {selected.published ? 'Retirer de la publication' : 'Publier'}
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>

      <ModalDialog open={isCreateOpen} onClose={() => setIsCreateOpen(false)}>
        <div className="p-6">
          <h3 className="text-[20px] font-bold leading-[28px] text-ink">Nouveau contenu</h3>
          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink">Titre</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ex. Bien préparer son détartrage"
                className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">Type</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as HealthContentType)}
                  className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
                >
                  <option value="HEALTH_TIP">Conseil santé</option>
                  <option value="FAQ">FAQ</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">Thème</label>
                <input
                  type="text"
                  value={newTheme}
                  onChange={(e) => setNewTheme(e.target.value)}
                  placeholder="Ex. Prévention"
                  className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink">Réponse</label>
              <textarea
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                rows={4}
                placeholder="Rédigez une réponse courte et claire…"
                className="w-full rounded-[12px] border border-border bg-app p-3 text-[14px] text-ink outline-none focus:border-deep"
              />
            </div>
          </div>
          <div className="mt-6 flex items-center justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
              Annuler
            </Button>
            <Button type="button" onClick={handleCreate}>
              Enregistrer
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  )
}
