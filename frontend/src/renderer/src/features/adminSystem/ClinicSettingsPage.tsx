import { useState } from 'react'
import { Building2, Check, Save } from 'lucide-react'
import { Button } from '../../components/Button'
import { INITIAL_CLINIC_SETTINGS } from '../../data/adminSystemMockData'
import type { ClinicSettingsState } from '../../types/adminSystem'
import { ClinicConfigTabs } from './ClinicConfigTabs'

export function ClinicSettingsPage(): React.JSX.Element {
  const [settings, setSettings] = useState<ClinicSettingsState>(INITIAL_CLINIC_SETTINGS)
  const [savedNotice, setSavedNotice] = useState(false)

  function handleSave(e: React.FormEvent): void {
    e.preventDefault()
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 3000)
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div>
        <div className="text-[13px] font-semibold text-muted">Administration</div>
        <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Paramètres du cabinet
        </h1>
        <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
          Les choix partagés par les deux postes du cabinet.
        </p>
      </div>

      <ClinicConfigTabs />

      {savedNotice && (
        <div
          role="status"
          className="inline-flex items-center gap-2 rounded-[16px] border border-deep/15 bg-tint px-4 py-3 text-[14px] font-semibold text-deep"
        >
          <Check className="size-4" />
          Paramètres enregistrés pour PC 1 et PC 2.
        </div>
      )}

      <form onSubmit={handleSave} className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-[12px] bg-tint text-deep">
            <Building2 className="size-4" />
          </div>
          <div>
            <h2 className="text-[20px] font-bold leading-[28px] text-ink">Horaires et seuils</h2>
            <p className="text-[14px] text-muted">
              Les plages ouvrent les créneaux sans proposer de rendez-vous.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink">
              Consultations du matin
            </label>
            <input
              type="text"
              value={settings.morningHours}
              onChange={(e) => setSettings((s) => ({ ...s, morningHours: e.target.value }))}
              className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink">
              Consultations de l’après-midi
            </label>
            <input
              type="text"
              value={settings.afternoonHours}
              onChange={(e) => setSettings((s) => ({ ...s, afternoonHours: e.target.value }))}
              className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink">
              Jours de fermeture
            </label>
            <input
              type="text"
              value={settings.closedDays}
              onChange={(e) => setSettings((s) => ({ ...s, closedDays: e.target.value }))}
              className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink">
              Durée moyenne de séance (min)
            </label>
            <input
              type="number"
              min={5}
              value={settings.avgSessionMinutes}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  avgSessionMinutes: Number.parseInt(e.target.value, 10) || 15
                }))
              }
              className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink tabular-nums outline-none focus:border-deep"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink">
              Objectif de nouveaux patients (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={settings.newPatientGoalPct}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  newPatientGoalPct: Number.parseInt(e.target.value, 10) || 0
                }))
              }
              className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink tabular-nums outline-none focus:border-deep"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink">
              Référence des absences (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={settings.absenceReferencePct}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  absenceReferencePct: Number.parseInt(e.target.value, 10) || 0
                }))
              }
              className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink tabular-nums outline-none focus:border-deep"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <Button type="submit">
            <Save className="size-4" />
            Enregistrer les paramètres
          </Button>
        </div>
      </form>
    </div>
  )
}
