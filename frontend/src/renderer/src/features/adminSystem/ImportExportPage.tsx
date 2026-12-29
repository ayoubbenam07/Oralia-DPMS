import { useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { Button } from '../../components/Button'
import { ClinicConfigTabs } from './ClinicConfigTabs'

export function ImportExportPage(): React.JSX.Element {
  const [notice, setNotice] = useState<string | null>(null)

  function handleImportClick(): void {
    setNotice('Sélection de fichier prête — les doublons seront vérifiés avant toute validation.')
  }

  function handleExportClick(): void {
    setNotice('Export contrôlé préparé (données autorisées uniquement).')
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div>
        <div className="text-[13px] font-semibold text-muted">Administration</div>
        <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Import et export de données
        </h1>
        <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
          Transférez les données du cabinet de façon contrôlée.
        </p>
      </div>

      <ClinicConfigTabs />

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

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <section className="flex flex-col justify-between gap-5 rounded-[24px] bg-card p-6 shadow-soft">
          <div>
            <div className="flex size-10 items-center justify-center rounded-[12px] bg-tint text-deep">
              <Upload className="size-5" />
            </div>
            <h2 className="mt-4 text-[20px] font-bold text-ink">Importer</h2>
            <p className="mt-1 text-[14px] text-muted">
              Vérifiez les fiches et doublons avant validation.
            </p>
          </div>
          <div>
            <Button type="button" variant="secondary" onClick={handleImportClick}>
              <Upload className="size-4" />
              Choisir un fichier
            </Button>
          </div>
        </section>

        <section className="flex flex-col justify-between gap-5 rounded-[24px] bg-card p-6 shadow-soft">
          <div>
            <div className="flex size-10 items-center justify-center rounded-[12px] bg-tint text-deep">
              <Download className="size-5" />
            </div>
            <h2 className="mt-4 text-[20px] font-bold text-ink">Exporter</h2>
            <p className="mt-1 text-[14px] text-muted">
              Préparez une copie des données autorisées.
            </p>
          </div>
          <div>
            <Button type="button" onClick={handleExportClick}>
              <Download className="size-4" />
              Préparer un export
            </Button>
          </div>
        </section>
      </div>
    </div>
  )
}
