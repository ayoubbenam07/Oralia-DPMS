import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, FileUp, Plus, Trash2 } from 'lucide-react'
import { importPaperRecords } from '../../api/patients.api'
import { Button } from '../../components/Button'
import { useClinicStore } from '../../hooks/useClinicStore'

interface PaperRow {
  surname: string
  firstName: string
  telephone: string
  notes: string
}

export function PaperImportPage(): React.JSX.Element {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { showToast } = useClinicStore()

  const [rows, setRows] = useState<PaperRow[]>([
    {
      surname: 'Bensalah',
      firstName: 'Lynda',
      telephone: '0551 74 29 10',
      notes: 'Fiche papier 2023 — Détartrage + composite 15'
    }
  ])

  const importMutation = useMutation({
    mutationFn: importPaperRecords,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['patients'] })
      showToast({
        title: `${created.length} fiche(s) papier importée(s)`,
        variant: 'success'
      })
      navigate('/patients')
    }
  })

  const updateRow = (index: number, field: keyof PaperRow, value: string): void => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)))
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('/patients')}
            className="mb-1.5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-deep hover:underline"
          >
            <ArrowLeft className="size-3.5" />
            Retour aux patients
          </button>
          <h1 className="text-[24px] font-bold leading-[30px] tracking-[-0.02em] text-ink">
            Import des fiches papier
          </h1>
          <p className="mt-0.5 text-[13px] text-muted">
            Numérisez les anciens dossiers papier du cabinet dans Oralia DPMS.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              setRows((prev) => [
                ...prev,
                { surname: '', firstName: '', telephone: '', notes: '' }
              ])
            }
          >
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Plus className="size-3.5 shrink-0" />
              Ajouter une ligne
            </span>
          </Button>
          <Button
            size="sm"
            disabled={
              importMutation.isPending ||
              rows.every((r) => !r.surname.trim() || !r.firstName.trim())
            }
            onClick={() =>
              importMutation.mutate(
                rows.filter((r) => r.surname.trim() && r.firstName.trim() && r.telephone.trim())
              )
            }
          >
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <FileUp className="size-3.5 shrink-0" />
              Importer ({rows.filter((r) => r.surname.trim() && r.firstName.trim()).length})
            </span>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 rounded-[16px] border border-border bg-card p-5 shadow-soft">
        {rows.map((row, index) => (
          <div
            key={index}
            className="grid grid-cols-1 items-center gap-3 rounded-[14px] border border-border bg-app p-3 md:grid-cols-12"
          >
            <input
              type="text"
              placeholder="Nom"
              value={row.surname}
              onChange={(e) => updateRow(index, 'surname', e.target.value)}
              className="h-[40px] rounded-[10px] border border-border bg-card px-3 text-[14px] text-ink md:col-span-2"
            />
            <input
              type="text"
              placeholder="Prénom"
              value={row.firstName}
              onChange={(e) => updateRow(index, 'firstName', e.target.value)}
              className="h-[40px] rounded-[10px] border border-border bg-card px-3 text-[14px] text-ink md:col-span-2"
            />
            <input
              type="tel"
              placeholder="Téléphone"
              value={row.telephone}
              onChange={(e) => updateRow(index, 'telephone', e.target.value)}
              className="h-[40px] rounded-[10px] border border-border bg-card px-3 text-[14px] text-ink md:col-span-3"
            />
            <input
              type="text"
              placeholder="Notes de la fiche papier (antécédents, actes)"
              value={row.notes}
              onChange={(e) => updateRow(index, 'notes', e.target.value)}
              className="h-[40px] rounded-[10px] border border-border bg-card px-3 text-[14px] text-ink md:col-span-4"
            />
            <div className="flex justify-end md:col-span-1">
              <button
                type="button"
                onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                className="rounded-[8px] p-2 text-muted hover:bg-rose hover:text-danger"
                aria-label="Supprimer la ligne"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
