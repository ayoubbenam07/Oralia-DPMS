import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react'
import { AvatarBadge } from '../../components/AvatarBadge'
import { Button } from '../../components/Button'
import { StatusPill } from '../../components/StatusPill'
import { KARIM_BENALI_RECORD } from '../../data/clinicMockData'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { can } from '../../lib/permissions'

const TABS = [
  'Résumé',
  'Anamnèse',
  'Odontogramme',
  'Plans',
  'Historique',
  'Paiements',
  'Ordonnances',
  'Documents'
] as const

type PatientTab = (typeof TABS)[number]

export function PatientCheckPage(): React.JSX.Element {
  const { persona } = useAuth()
  const { karimSuspended, setKarimSuspended, openModal, showToast } = useClinicStore()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<PatientTab>('Résumé')

  const isDentist = persona.role === 'DENTIST'
  const canSeeClinical = can(persona.role, 'patients_clinical')
  const canSeeAnamnese = can(persona.role, 'anamnese')
  const canSeePlansPrices = can(persona.role, 'plans_prices')
  const canSeePayments = can(persona.role, 'payments_one')

  const handleToggleSuspension = (): void => {
    if (!isDentist) {
      showToast({
        title: 'Action réservée au Dentiste',
        detail: 'Seul le Dentiste peut lever ou rétablir une suspension médicale.',
        variant: 'error'
      })
      return
    }
    const next = !karimSuspended
    setKarimSuspended(next)
    showToast(
      next
        ? 'Suspension médicale rétablie sur le dossier P-0024.'
        : 'Suspension levée par Dr. Benali — passage au fauteuil autorisé.'
    )
  }

  const handleVerifyChairPass = (): void => {
    if (karimSuspended) {
      showToast({
        title: 'Passage bloqué : suspension médicale active.',
        variant: 'error'
      })
      openModal('suspended-treatment')
    } else {
      showToast('Dossier validé : Karim Benali autorisé au fauteuil.')
      navigate('/queue')
    }
  }

  const renderRestrictedNotice = (zoneLabel: string): React.JSX.Element => (
    <section className="max-w-[680px] rounded-[24px] bg-card p-6 shadow-soft">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-app text-muted">
          <Lock className="size-4" />
        </div>
        <div>
          <h2 className="text-[18px] font-bold text-ink">{zoneLabel} restreinte</h2>
          <p className="mt-1 text-[14px] text-muted">
            Votre rôle ({persona.roleLabel}) n’a pas accès au détail de cette section selon les
            autorisations du cabinet.
          </p>
        </div>
      </div>
    </section>
  )

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      {/* Patient Identity Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <AvatarBadge initials={KARIM_BENALI_RECORD.initials} tone="teal" size="lg" />
          <div>
            <h1 className="text-[32px] font-bold leading-[40px] text-ink">
              {KARIM_BENALI_RECORD.fullName}
            </h1>
            <p className="text-[14px] font-medium text-muted">
              {KARIM_BENALI_RECORD.age} ans · {KARIM_BENALI_RECORD.phone} · Dossier{' '}
              {KARIM_BENALI_RECORD.dossierId}
            </p>
          </div>
          {canSeeAnamnese && (
            <Button type="button" onClick={() => setActiveTab('Anamnèse')} className="ml-2">
              Consulter l’anamnèse
            </Button>
          )}
        </div>

        {isDentist && (
          <Button type="button" variant="secondary" onClick={handleToggleSuspension}>
            <ShieldCheck className="size-4" />
            {karimSuspended ? 'Lever la suspension' : 'Rétablir la suspension'}
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Sections du dossier">
        {TABS.map((tab) => {
          const selected = tab === activeTab
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab)}
              className={[
                'cursor-pointer rounded-[12px] px-4 py-2 text-[14px] font-semibold transition',
                selected ? 'bg-tint text-deep' : 'text-muted hover:bg-card hover:text-ink'
              ].join(' ')}
            >
              {tab}
            </button>
          )
        })}
      </div>

      {/* Persistent Medical Alert Banner */}
      {karimSuspended ? (
        <div className="rounded-[18px] bg-rose px-6 py-4 text-red-text">
          <div className="flex flex-wrap items-center gap-4 text-[14px] font-bold">
            <span>{KARIM_BENALI_RECORD.medicalAlert}</span>
            <span>Allergie à la pénicilline</span>
          </div>
          <p className="mt-1 text-[14px] font-medium">
            Traitement suspendu — tension non stabilisée. Avis cardiologue requis.
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-[18px] bg-tint px-6 py-4 text-deep">
          <CheckCircle2 className="size-5 shrink-0" />
          <div className="text-[14px] font-semibold">
            Suspension levée par Dr. Benali · Avis cardiologue validé (allergie pénicilline
            maintenue en vigilance).
          </div>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'Anamnèse' &&
        (canSeeAnamnese ? (
          <section className="max-w-[680px] rounded-[24px] bg-card p-6 shadow-soft">
            <h2 className="text-[20px] font-bold text-ink">Anamnèse médicale</h2>
            <ul className="mt-4 space-y-2.5 text-[15px] text-ink">
              <li>• Antécédents cardiaques suivis · Hypertension artérielle</li>
              <li>• Diabète de type 2 équilibré</li>
              <li className="font-semibold text-red-text">• Allergie déclarée : Pénicilline</li>
              <li>
                • Statut :{' '}
                {karimSuspended
                  ? 'Suspension active en attente d’avis cardiologique'
                  : 'Suspension levée par le Dentiste'}
              </li>
            </ul>
          </section>
        ) : (
          renderRestrictedNotice('Anamnèse médicale')
        ))}

      {activeTab === 'Odontogramme' &&
        (canSeeClinical ? (
          <section className="max-w-[680px] rounded-[24px] bg-card p-6 shadow-soft">
            <h2 className="text-[20px] font-bold text-ink">Odontogramme · Dents suivies</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[14px] border border-border bg-app p-4">
                <div className="text-[13px] font-semibold text-muted">Dent 36</div>
                <div className="mt-1 text-[16px] font-bold text-ink">Implant posé (phase 1)</div>
              </div>
              <div className="rounded-[14px] border border-border bg-app p-4">
                <div className="text-[13px] font-semibold text-muted">Dent 46</div>
                <div className="mt-1 text-[16px] font-bold text-ink">
                  Implant programmé (séance 3/4)
                </div>
              </div>
            </div>
          </section>
        ) : (
          renderRestrictedNotice('Odontogramme')
        ))}

      {activeTab === 'Historique' && (
        <section className="max-w-[680px] rounded-[24px] bg-card p-6 shadow-soft">
          <h2 className="text-[20px] font-bold text-ink">Historique des passages</h2>
          <div className="mt-4 divide-y divide-border text-[14px]">
            <div className="flex items-center justify-between py-3">
              <div>
                <div className="font-semibold text-ink">12/05/2026 · Contrôle tensionnel</div>
                <div className="text-muted">Séance reportée · avis cardiologue demandé</div>
              </div>
              <StatusPill tone="rose">Suspendu</StatusPill>
            </div>
            <div className="flex items-center justify-between py-3">
              <div>
                <div className="font-semibold text-ink">14/04/2026 · Pose implant dent 36</div>
                <div className="text-muted">Séance 2/4 réalisée</div>
              </div>
              <StatusPill tone="teal">Terminée</StatusPill>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'Paiements' &&
        (canSeePayments ? (
          <section className="max-w-[680px] rounded-[24px] bg-card p-6 shadow-soft">
            <h2 className="text-[20px] font-bold text-ink">Suivi des paiements</h2>
            <div className="mt-4 grid grid-cols-3 gap-4">
              <div>
                <div className="text-[13px] text-muted">Convenu</div>
                <div className="mt-0.5 text-[20px] font-bold text-ink">120 000 DA</div>
              </div>
              <div>
                <div className="text-[13px] text-muted">Payé</div>
                <div className="mt-0.5 text-[20px] font-bold text-ink">60 000 DA</div>
              </div>
              <div>
                <div className="text-[13px] text-muted">Reste</div>
                <div className="mt-0.5 text-[20px] font-bold text-ink">60 000 DA</div>
              </div>
            </div>
          </section>
        ) : (
          renderRestrictedNotice('Données financières')
        ))}

      {activeTab === 'Ordonnances' &&
        (canSeeClinical ? (
          <section className="max-w-[680px] rounded-[24px] bg-card p-6 shadow-soft">
            <h2 className="text-[20px] font-bold text-ink">Ordonnances récentes</h2>
            <p className="mt-2 text-[14px] font-semibold text-red-text">
              Alerte active : ne jamais prescrire de bêta-lactamines (pénicilline).
            </p>
            <div className="mt-3 rounded-[14px] border border-border bg-app p-4 text-[14px] text-ink">
              14/04/2026 · Clindamycine 300 mg + Paracétamol 1 g · 7 jours
            </div>
          </section>
        ) : (
          renderRestrictedNotice('Ordonnances')
        ))}

      {activeTab === 'Documents' && (
        <section className="max-w-[680px] rounded-[24px] bg-card p-6 shadow-soft">
          <h2 className="text-[20px] font-bold text-ink">Documents du dossier</h2>
          <div className="mt-4 divide-y divide-border text-[14px]">
            <div className="flex items-center justify-between py-3">
              <span className="font-semibold text-ink">Lettre d’orientation cardiologie</span>
              <StatusPill tone="amber">En attente</StatusPill>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="font-semibold text-ink">Radiographie panoramique · 02/04/2026</span>
              <StatusPill tone="teal">Archivé</StatusPill>
            </div>
          </div>
        </section>
      )}

      {(activeTab === 'Résumé' || activeTab === 'Plans') && (
        <section className="max-w-[680px] rounded-[24px] bg-card p-6 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[20px] font-bold leading-[28px] text-ink">
              Plan de traitement actif
            </h2>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-[16px] font-semibold text-ink">
              {KARIM_BENALI_RECORD.activePlanTitle}
            </span>
            <StatusPill tone="teal">{KARIM_BENALI_RECORD.activePlanSessions}</StatusPill>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-tint">
            <div
              className="h-full rounded-full bg-action"
              style={{ width: `${KARIM_BENALI_RECORD.activePlanProgressPct}%` }}
            />
          </div>

          {canSeePayments || canSeePlansPrices ? (
            <div className="mt-6 grid grid-cols-3 gap-4">
              <div>
                <div className="text-[13px] text-muted">Convenu</div>
                <div className="mt-0.5 text-[20px] font-bold text-ink">120 000 DA</div>
              </div>
              <div>
                <div className="text-[13px] text-muted">Payé</div>
                <div className="mt-0.5 text-[20px] font-bold text-ink">60 000 DA</div>
              </div>
              <div>
                <div className="text-[13px] text-muted">Reste</div>
                <div className="mt-0.5 text-[20px] font-bold text-ink">60 000 DA</div>
              </div>
            </div>
          ) : (
            <p className="mt-5 text-[13px] font-medium text-muted">
              Montants financiers masqués pour le rôle {persona.roleLabel}.
            </p>
          )}

          <div className="mt-5 space-y-1 text-[13px] text-muted">
            <div>Dernière séance · {KARIM_BENALI_RECORD.lastVisitDate}</div>
            <div>Prochaine séance · {KARIM_BENALI_RECORD.nextVisitDate}</div>
          </div>
        </section>
      )}

      {/* Bottom Simulation Action */}
      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="ghost" onClick={() => navigate('/queue')}>
          Retour à la file
        </Button>
        <Button type="button" variant="secondary" onClick={handleVerifyChairPass}>
          Vérifier le passage au fauteuil
        </Button>
      </div>
    </div>
  )
}
