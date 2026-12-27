import { useState } from 'react'
import { FileText, Pencil } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_CARE_CATEGORIES } from '../../data/adminSystemMockData'
import type { CareCategoryItem } from '../../types/adminSystem'
import { ClinicConfigTabs } from './ClinicConfigTabs'

export function CatalogTemplatesPage(): React.JSX.Element {
  const [categories, setCategories] = useState<CareCategoryItem[]>(INITIAL_CARE_CATEGORIES)
  const [selected, setSelected] = useState<CareCategoryItem | null>(null)
  const [draftBody, setDraftBody] = useState('')

  function openEditor(item: CareCategoryItem): void {
    setSelected(item)
    setDraftBody(item.templateBody)
  }

  function handleSave(): void {
    if (!selected) return
    setCategories((prev) =>
      prev.map((item) =>
        item.id === selected.id ? { ...item, templateBody: draftBody.trim() } : item
      )
    )
    setSelected(null)
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div>
        <div className="text-[13px] font-semibold text-muted">Administration</div>
        <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Catalogue de soins et modèles de notes
        </h1>
        <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
          Consultez les catégories et adaptez les modèles de note.
        </p>
      </div>

      <ClinicConfigTabs />

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-[12px] bg-tint text-deep">
            <FileText className="size-4" />
          </div>
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">Catégories de soins</h2>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Catégorie</th>
                <th className="py-3 pr-4">Modèle associé</th>
                <th className="py-3 pr-4">Consignes</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {categories.map((item) => (
                <tr key={item.id}>
                  <td className="py-3.5 pr-4 font-semibold text-ink">{item.category}</td>
                  <td className="py-3.5 pr-4 text-ink">{item.noteTemplate}</td>
                  <td className="py-3.5 pr-4">
                    <StatusPill tone="teal">{item.instructionsStatus}</StatusPill>
                  </td>
                  <td className="py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => openEditor(item)}
                      className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-deep hover:underline"
                    >
                      <Pencil className="size-4" />
                      Adapter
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
            <h3 className="text-[20px] font-bold text-ink">{selected.category}</h3>
            <p className="mt-1 text-[14px] text-muted">Modèle : {selected.noteTemplate}</p>
            <textarea
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              rows={5}
              className="mt-4 w-full rounded-[14px] border border-border bg-app p-3 text-[14px] leading-[22px] text-ink outline-none focus:border-deep"
            />
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setSelected(null)}>
                Annuler
              </Button>
              <Button type="button" onClick={handleSave}>
                Enregistrer
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  )
}
