import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AvatarBadge } from '../../components/AvatarBadge'
import { Button } from '../../components/Button'
import { StatusPill } from '../../components/StatusPill'
import { KARIM_BENALI_RECORD } from '../../data/clinicMockData'
import { useClinicStore } from '../../hooks/useClinicStore'

const TABS = [
  'Résumé',
  'Anamnèse',
  'Odontogramme',
  'Plans',
  'Historique',
  'Paiements',
  'Ordonnances',
  'Documents'
]

export function PatientCheckPage(): React.JSX.Element {
  const { openModal, showToast } = useClinicStore()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('Résumé')

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      {/* Patient Identity Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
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
          <Button type="button" onClick={() => setActiveTab('Anamnèse')} className="ml-2">
            Consulter l’anamnèse
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const selected = tab === activeTab
          return (
            <button
              key={tab}
              type="button"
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
      <div className="rounded-[18px] bg-rose px-6 py-4 text-red-text">
        <div className="flex flex-wrap items-center gap-4 text-[14px] font-bold">
          <span>{KARIM_BENALI_RECORD.medicalAlert}</span>
          <span>Allergie à la pénicilline</span>
        </div>
        <p className="mt-1 text-[14px] font-medium">
          Traitement suspendu — tension non stabilisée. Avis cardiologue requis.
        </p>
      </div>

      {/* Active Treatment Plan Card */}
      {activeTab === 'Anamnèse' ? (
        <section className="max-w-[680px] rounded-[24px] bg-card p-6 shadow-soft">
          <h2 className="text-[20px] font-bold text-ink">Anamnèse médicale</h2>
          <ul className="mt-4 space-y-2.5 text-[15px] text-ink">
            <li>• Antécédents cardiaques suivis · Hypertension artérielle</li>
            <li>• Diabète de type 2 équilibré</li>
            <li className="font-semibold text-red-text">• Allergie déclarée : Pénicilline</li>
            <li>• Suspension active en attente d’avis cardiologique</li>
          </ul>
        </section>
      ) : (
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
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            showToast('Passage bloqué : suspension médicale active.')
            openModal('suspended-treatment')
          }}
        >
          Vérifier le passage au fauteuil
        </Button>
      </div>
    </div>
  )
}
