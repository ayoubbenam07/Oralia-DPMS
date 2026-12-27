import { useState } from 'react'
import { Eye, FileSpreadsheet, Pencil } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_DOCUMENT_TEMPLATES } from '../../data/adminSystemMockData'
import type { DocumentTemplateItem } from '../../types/adminSystem'
import { ClinicConfigTabs } from './ClinicConfigTabs'

export function DocumentTemplatesPage(): React.JSX.Element {
  const [templates, setTemplates] = useState<DocumentTemplateItem[]>(INITIAL_DOCUMENT_TEMPLATES)
  const [selected, setSelected] = useState<DocumentTemplateItem | null>(null)
  const [draft, setDraft] = useState('')
  const [isEditing, setIsEditing] = useState(false)

  function openDoc(doc: DocumentTemplateItem): void {
    setSelected(doc)
    setDraft(doc.previewText)
    setIsEditing(false)
  }

  function handleSave(): void {
    if (!selected) return
    setTemplates((prev) =>
      prev.map((d) =>
        d.id === selected.id ? { ...d, previewText: draft.trim(), updatedAt: '27/12' } : d
      )
    )
    setSelected({ ...selected, previewText: draft.trim(), updatedAt: '27/12' })
    setIsEditing(false)
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div>
        <div className="text-[13px] font-semibold text-muted">Administration</div>
        <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Modèles de documents
        </h1>
        <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
          Personnalisez les documents aux couleurs du cabinet.
        </p>
      </div>

      <ClinicConfigTabs />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {templates.map((doc) => (
          <section
            key={doc.id}
            className="flex flex-col justify-between gap-4 rounded-[24px] bg-card p-6 shadow-soft"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex size-10 items-center justify-center rounded-[12px] bg-tint text-deep">
                  <FileSpreadsheet className="size-5" />
                </div>
                <StatusPill tone="teal">Format {doc.format}</StatusPill>
              </div>
              <h2 className="mt-4 text-[18px] font-bold text-ink">{doc.name}</h2>
              <p className="mt-1 text-[14px] text-muted">{doc.subtitle}</p>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4">
              <span className="text-[13px] text-muted">Mis à jour {doc.updatedAt}</span>
              <button
                type="button"
                onClick={() => openDoc(doc)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-[14px] font-bold text-deep hover:underline"
              >
                <Eye className="size-4" />
                Aperçu
              </button>
            </div>
          </section>
        ))}
      </div>

      <ModalDialog open={selected !== null} onClose={() => setSelected(null)}>
        {selected && (
          <div className="p-6">
            <h3 className="text-[20px] font-bold text-ink">{selected.name}</h3>
            <p className="mt-1 text-[14px] text-muted">{selected.subtitle}</p>

            {isEditing ? (
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={6}
                className="mt-4 w-full rounded-[14px] border border-border bg-app p-3 text-[14px] leading-[22px] text-ink outline-none focus:border-deep"
              />
            ) : (
              <div className="mt-4 rounded-[14px] border border-border bg-app p-4 whitespace-pre-line text-[14px] leading-[22px] text-ink">
                {selected.previewText}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setSelected(null)}>
                Fermer
              </Button>
              {isEditing ? (
                <Button type="button" onClick={handleSave}>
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
    </div>
  )
}
