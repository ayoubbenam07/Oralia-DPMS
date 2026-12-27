import { useState } from 'react'
import { Link2, ShieldCheck } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_CONSENT_RULES } from '../../data/adminSystemMockData'
import type { ConsentRuleItem } from '../../types/adminSystem'
import { ClinicConfigTabs } from './ClinicConfigTabs'

export function OraliaConsentsPage(): React.JSX.Element {
  const [rules, setRules] = useState<ConsentRuleItem[]>(INITIAL_CONSENT_RULES)
  const [isManageOpen, setIsManageOpen] = useState(false)

  function toggleRule(id: string): void {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)))
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div>
        <div className="text-[13px] font-semibold text-muted">Administration</div>
        <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Lien Oralia et consentements
        </h1>
        <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
          Maîtrisez ce qui peut être partagé hors du réseau du cabinet.
        </p>
      </div>

      <ClinicConfigTabs />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="flex flex-col justify-between gap-4 rounded-[24px] bg-card p-6 shadow-soft">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-[12px] bg-tint text-deep">
                <Link2 className="size-5" />
              </div>
              <div>
                <h2 className="text-[18px] font-bold text-ink">Lien Oralia</h2>
                <p className="text-[14px] text-muted">
                  Les échanges autorisés restent visibles ici.
                </p>
              </div>
            </div>
            <StatusPill tone="teal">Actif</StatusPill>
          </div>
          <div className="rounded-[14px] bg-app px-4 py-3 text-[14px] text-ink">
            {rules.filter((r) => r.enabled).length} autorisation(s) active(s) sur {rules.length}.
          </div>
        </section>

        <section className="flex flex-col justify-between gap-4 rounded-[24px] bg-card p-6 shadow-soft">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-[12px] bg-tint text-deep">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <h2 className="text-[18px] font-bold text-ink">Partage limité par défaut</h2>
              <p className="mt-1 text-[14px] leading-[20px] text-muted">
                Seuls le jeton de rendez-vous, le nombre de patients devant, l’attente et l’appel
                sortent du réseau.
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="button" onClick={() => setIsManageOpen(true)}>
              Gérer les consentements
            </Button>
          </div>
        </section>
      </div>

      <ModalDialog open={isManageOpen} onClose={() => setIsManageOpen(false)}>
        <div className="p-6">
          <h3 className="text-[20px] font-bold text-ink">Gérer les consentements</h3>
          <p className="mt-1 text-[14px] text-muted">
            Choisissez les données autorisées à transiter par le Lien Oralia.
          </p>

          <div className="mt-5 space-y-3">
            {rules.map((rule) => (
              <label
                key={rule.id}
                className="flex cursor-pointer items-start justify-between gap-4 rounded-[14px] border border-border bg-app px-4 py-3"
              >
                <div>
                  <div className="text-[14px] font-semibold text-ink">{rule.label}</div>
                  <div className="mt-0.5 text-[12px] text-muted">{rule.description}</div>
                </div>
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={() => toggleRule(rule.id)}
                  className="mt-1 size-4 shrink-0 accent-deep"
                />
              </label>
            ))}
          </div>

          <div className="mt-6 flex justify-end">
            <Button type="button" onClick={() => setIsManageOpen(false)}>
              Fermer
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  )
}
