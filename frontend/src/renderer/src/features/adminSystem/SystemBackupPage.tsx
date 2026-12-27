import { useState } from 'react'
import { DatabaseBackup, HardDrive, History, RotateCcw, ShieldCheck } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_BACKUPS } from '../../data/adminSystemMockData'
import type { BackupEntry } from '../../types/adminSystem'
import { SystemTabs } from './SystemTabs'

export function SystemBackupPage(): React.JSX.Element {
  const [backups, setBackups] = useState<BackupEntry[]>(INITIAL_BACKUPS)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [restoreTarget, setRestoreTarget] = useState<BackupEntry | null>(null)
  const [confirmRestore, setConfirmRestore] = useState<BackupEntry | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  function handleRunBackupNow(): void {
    const now = new Date()
    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const created: BackupEntry = {
      id: `bk-${Date.now()}`,
      dateLabel: '27/12/2026',
      timeLabel,
      sizeLabel: '149 Mo',
      destination: 'Stockage local sécurisé',
      status: 'SUCCESS'
    }
    setBackups((prev) => [created, ...prev])
    setNotice(`Sauvegarde manuelle créée à ${timeLabel}.`)
  }

  function handleExecuteRestore(): void {
    if (!confirmRestore) return
    setNotice(
      `Restauration simulée de la sauvegarde du ${confirmRestore.dateLabel} à ${confirmRestore.timeLabel}.`
    )
    setConfirmRestore(null)
    setRestoreTarget(null)
  }

  const latest = backups[0]

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[13px] font-semibold text-muted">Administration</div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Sauvegarde et restauration
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Protégez vos données et retrouvez une version antérieure.
          </p>
        </div>

        <Button type="button" onClick={handleRunBackupNow}>
          <DatabaseBackup className="size-4" />
          Sauvegarder maintenant
        </Button>
      </div>

      <SystemTabs />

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

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section className="flex flex-col justify-between gap-4 rounded-[24px] bg-card p-6 shadow-soft lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-[12px] bg-tint text-deep">
                <DatabaseBackup className="size-5" />
              </div>
              <div>
                <h2 className="text-[18px] font-bold text-ink">Dernière sauvegarde</h2>
                <p className="text-[14px] text-muted">
                  Copie automatique quotidienne de la base locale.
                </p>
              </div>
            </div>
            <StatusPill tone="teal">Réussie</StatusPill>
          </div>

          <div className="text-[28px] font-bold leading-[36px] text-ink tabular-nums">
            Aujourd’hui à {latest.timeLabel}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="secondary" onClick={() => setIsHistoryOpen(true)}>
              <History className="size-4" />
              Voir les 7 dernières sauvegardes
            </Button>
            <Button type="button" variant="ghost" onClick={() => setRestoreTarget(latest)}>
              <RotateCcw className="size-4" />
              Restaurer une sauvegarde
            </Button>
          </div>
        </section>

        <div className="flex flex-col gap-5">
          <section className="rounded-[24px] bg-card p-6 shadow-soft">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="size-5 text-deep" />
              <h2 className="text-[16px] font-bold text-ink">Protection automatique</h2>
            </div>
            <p className="mt-2 text-[14px] leading-[21px] text-muted">
              Les copies sont conservées hors du poste principal.
            </p>
          </section>

          <section className="rounded-[24px] bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <HardDrive className="size-5 text-amber-text" />
                <h2 className="text-[16px] font-bold text-ink">Disque externe</h2>
              </div>
              <StatusPill tone="amber">À confirmer</StatusPill>
            </div>
            <p className="mt-2 text-[14px] leading-[21px] text-muted">
              Destination à confirmer pour le cabinet.
            </p>
          </section>
        </div>
      </div>

      {/* M1-historique */}
      <ModalDialog
        open={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        maxWidthClass="max-w-[680px]"
      >
        <div className="p-6">
          <h3 className="text-[20px] font-bold text-ink">Historique des sauvegardes</h3>
          <p className="mt-1 text-[14px] text-muted">
            Les 7 dernières copies vérifiées de la base locale.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border text-[13px] font-semibold text-muted">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Heure</th>
                  <th className="py-2.5 pr-4">Taille</th>
                  <th className="py-2.5 pr-4">Statut</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[14px]">
                {backups.slice(0, 7).map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-3 pr-4 font-semibold text-ink tabular-nums">
                      {entry.dateLabel}
                    </td>
                    <td className="py-3 pr-4 text-ink tabular-nums">{entry.timeLabel}</td>
                    <td className="py-3 pr-4 text-muted tabular-nums">{entry.sizeLabel}</td>
                    <td className="py-3 pr-4">
                      <StatusPill tone="teal">Réussie</StatusPill>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setIsHistoryOpen(false)
                          setRestoreTarget(entry)
                        }}
                        className="cursor-pointer font-bold text-deep hover:underline"
                      >
                        Restaurer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex justify-end">
            <Button type="button" variant="secondary" onClick={() => setIsHistoryOpen(false)}>
              Fermer
            </Button>
          </div>
        </div>
      </ModalDialog>

      {/* M1-restauration */}
      <ModalDialog open={restoreTarget !== null} onClose={() => setRestoreTarget(null)}>
        {restoreTarget && (
          <div className="p-6">
            <h3 className="text-[20px] font-bold text-ink">Restaurer une sauvegarde</h3>
            <p className="mt-1 text-[14px] text-muted">
              Vérifiez la version sélectionnée avant de continuer.
            </p>
            <div className="mt-5 space-y-2.5 rounded-[16px] bg-app p-4 text-[14px]">
              <div className="flex justify-between">
                <span className="text-muted">Date</span>
                <span className="font-semibold text-ink tabular-nums">
                  {restoreTarget.dateLabel} · {restoreTarget.timeLabel}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Taille</span>
                <span className="font-semibold text-ink tabular-nums">
                  {restoreTarget.sizeLabel}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Destination</span>
                <span className="font-semibold text-ink">{restoreTarget.destination}</span>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setRestoreTarget(null)}>
                Annuler
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const chosen = restoreTarget
                  setRestoreTarget(null)
                  setConfirmRestore(chosen)
                }}
              >
                Continuer
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* M1-confirmation */}
      <ModalDialog open={confirmRestore !== null} onClose={() => setConfirmRestore(null)}>
        {confirmRestore && (
          <div className="p-6">
            <h3 className="text-[20px] font-bold text-ink">Confirmer la restauration</h3>
            <p className="mt-2 text-[14px] leading-[21px] text-muted">
              La base locale sera replacée à l’état du{' '}
              <strong className="text-ink">
                {confirmRestore.dateLabel} à {confirmRestore.timeLabel}
              </strong>
              . Une sauvegarde de sécurité sera conservée.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setConfirmRestore(null)}>
                Annuler
              </Button>
              <Button type="button" variant="danger" onClick={handleExecuteRestore}>
                Confirmer la restauration
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  )
}
