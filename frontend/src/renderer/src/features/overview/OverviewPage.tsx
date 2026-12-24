import { Calendar, Clock, Sparkles, Users, Wallet } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { KpiCard } from '../../components/KpiCard'
import {
  ASSISTANT_CABINET_REMINDERS,
  ASSISTANT_MEDICAL_ALERTS,
  CRITICAL_ALERTS_DENTIST,
  INCOMPLETE_DOSSIERS,
  NEW_DOSSIERS_TODAY
} from '../../data/clinicMockData'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import type { StaffRole } from '../../types/auth'
import { OverviewListCard, type OverviewListRow } from './OverviewListCard'
import { PatientFlowChart } from './PatientFlowChart'
import { RevenueTrendChart } from './RevenueTrendChart'

interface OverviewPageProps {
  forcedRole?: StaffRole
}

const ROLE_SUBTITLES: Record<StaffRole, string> = {
  DENTIST: 'Votre journée au cabinet, en un coup d’œil.',
  INFORMATICIENNE: 'Suivez les dossiers à renseigner et les nouvelles arrivées.',
  RECEPTIONIST: 'Préparez les arrivées et les rendez-vous à confirmer.',
  ASSISTANT: 'Gardez le fil des séances et de la préparation du fauteuil.'
}

export function OverviewPage({ forcedRole }: OverviewPageProps): React.JSX.Element {
  const { persona } = useAuth()
  const { queue, tomorrowReminders, openDrawer, loadNadiaInChair, loadRachidInChair } =
    useClinicStore()
  const navigate = useNavigate()

  const activeRole: StaffRole = forcedRole ?? persona.role
  const greetingName =
    activeRole === 'DENTIST'
      ? 'Dr. Benali'
      : activeRole === 'INFORMATICIENNE'
        ? 'Sarah'
        : activeRole === 'RECEPTIONIST'
          ? 'Yasmine'
          : 'Fatima'

  const waitingRows: OverviewListRow[] = queue.slice(0, 3).map((item) => ({
    id: item.id,
    title: item.fullName,
    subtitle: item.reason,
    rightLabel: item.status === 'LEFT' ? 'Sorti' : item.waitLabel,
    rightTone: item.status === 'LEFT' ? 'amber' : item.isNewPatient ? 'violet' : 'muted',
    avatarInitials: item.initials,
    avatarTone: item.avatarTone,
    onClick: () => {
      if (item.id === 'q-nadia' && activeRole === 'DENTIST') {
        loadNadiaInChair()
        navigate('/b5')
      } else {
        navigate('/queue')
      }
    }
  }))

  const dentistAlertRows: OverviewListRow[] = CRITICAL_ALERTS_DENTIST.map((alert) => ({
    id: alert.id,
    title: alert.title,
    subtitle: alert.detail,
    rightLabel: alert.statusLabel,
    rightTone: alert.severity === 'danger' ? 'danger' : 'amber',
    dotSeverity: alert.severity,
    onClick: () => {
      if (alert.route === '/b5') {
        loadRachidInChair()
      }
      navigate(alert.route)
    }
  }))

  const incompleteRows: OverviewListRow[] = INCOMPLETE_DOSSIERS.map((d) => ({
    id: d.id,
    title: d.patientName,
    subtitle: d.reason,
    rightLabel: d.missingField,
    rightTone: 'muted',
    avatarInitials: d.initials,
    avatarTone: 'teal',
    onClick: () => navigate('/patients')
  }))

  const newDossierRows: OverviewListRow[] = NEW_DOSSIERS_TODAY.map((d) => ({
    id: d.id,
    title: d.patientName,
    subtitle: d.reason,
    rightLabel: d.time,
    rightTone: 'muted',
    avatarInitials: d.initials,
    avatarTone: 'teal',
    onClick: () => navigate('/patients')
  }))

  const nextArrivalsRows: OverviewListRow[] = queue.slice(0, 3).map((item) => ({
    id: item.id,
    title: item.fullName,
    subtitle: item.id === 'q-nadia' ? item.reason : 'Rendez-vous du jour',
    rightLabel: item.status === 'LEFT' ? 'Sorti' : 'Arrivée',
    rightTone: item.status === 'LEFT' ? 'amber' : 'muted',
    avatarInitials: item.initials,
    avatarTone: item.status === 'LEFT' ? 'amber' : 'teal',
    onClick: () => navigate('/queue')
  }))

  const tomorrowRows: OverviewListRow[] = tomorrowReminders.slice(0, 3).map((r) => ({
    id: r.id,
    title: r.patientName,
    subtitle: r.time,
    rightLabel:
      r.status === 'CONFIRMED'
        ? 'Confirmé'
        : r.status === 'REMINDER_SENT'
          ? 'Rappel envoyé'
          : 'Sans réponse',
    rightTone: r.status === 'NO_RESPONSE' ? 'amber' : 'muted',
    avatarInitials: r.initials,
    avatarTone: r.avatarTone,
    onClick: () => navigate('/followups/tomorrow')
  }))

  const assistantMedicalRows: OverviewListRow[] = ASSISTANT_MEDICAL_ALERTS.map((m) => ({
    id: m.id,
    title: m.patientName,
    subtitle: m.detail,
    rightLabel: m.statusLabel,
    rightTone: m.severity === 'danger' ? 'danger' : 'amber',
    dotSeverity: m.severity,
    onClick: () => {
      if (m.statusLabel === 'Au fauteuil') {
        loadRachidInChair()
        navigate('/b5')
      } else if (m.targetPatientId === 'p-karim') {
        navigate('/queue/c4a')
      } else {
        navigate('/patients')
      }
    }
  }))

  const assistantCabinetRows: OverviewListRow[] = ASSISTANT_CABINET_REMINDERS.map((r) => ({
    id: r.id,
    title: r.title,
    subtitle: r.detail,
    rightLabel: r.statusLabel,
    rightTone: r.tone === 'warning' ? 'amber' : 'muted',
    avatarInitials: r.code,
    avatarTone: r.tone === 'warning' ? 'warning' : 'teal',
    onClick: () => navigate(r.tone === 'warning' ? '/stock/alerts' : '/sterilization')
  }))

  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Bonjour, {greetingName}
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            {ROLE_SUBTITLES[activeRole]}
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-[12px] border border-border bg-card px-3 py-2 text-[13px] font-semibold leading-[18px] text-muted">
          <Calendar className="size-[18px] text-muted" />
          <span>Mercredi 25 novembre 2026</span>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={<Users className="size-[18px]" />}
          label="Patients du jour"
          value="24"
          variation="14 terminés"
        />

        {(activeRole === 'DENTIST' || activeRole === 'INFORMATICIENNE') && (
          <>
            <KpiCard
              icon={<Sparkles className="size-[18px]" />}
              label="Nouveaux patients"
              value="41,7 %"
              variation="↑ 1,7 pt / cible"
            />
            <KpiCard
              icon={<Clock className="size-[18px]" />}
              label="Taux d’absence"
              value="12,5 %"
              variation="↓ 12,5 pt / réf."
            />
          </>
        )}

        {activeRole === 'DENTIST' && (
          <KpiCard
            icon={<Wallet className="size-[18px]" />}
            label="Recette du jour"
            value="45 000 DA"
            variation="7 reçus"
          />
        )}

        {activeRole === 'RECEPTIONIST' && (
          <>
            <KpiCard
              icon={<Sparkles className="size-[18px]" />}
              label="Nouveaux patients"
              value="41,7 %"
              variation="Cible · 40 %"
            />
            <KpiCard
              icon={<Wallet className="size-[18px]" />}
              label="À encaisser"
              value="7"
              variation="Dossiers prévus"
            />
          </>
        )}

        {activeRole === 'ASSISTANT' && (
          <KpiCard
            icon={<Clock className="size-[18px]" />}
            label="En attente"
            value={String(queue.length)}
            variation="1 patient sorti"
          />
        )}
      </div>

      {/* B1: Dentist Charts Row */}
      {activeRole === 'DENTIST' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <RevenueTrendChart />
          </div>
          <div className="lg:col-span-5">
            <PatientFlowChart />
          </div>
        </div>
      )}

      {/* B1: Dentist Bottom Cards */}
      {activeRole === 'DENTIST' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <OverviewListCard
            title="Salle d’attente"
            count={queue.length}
            onActionClick={() => navigate('/queue')}
            rows={waitingRows}
          />
          <OverviewListCard
            title="Alertes critiques"
            count={CRITICAL_ALERTS_DENTIST.length}
            onActionClick={() => navigate('/stock/alerts')}
            rows={dentistAlertRows}
          />
        </div>
      )}

      {/* B2: Informaticienne Cards */}
      {activeRole === 'INFORMATICIENNE' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <OverviewListCard
            title="À compléter"
            count={INCOMPLETE_DOSSIERS.length}
            onActionClick={() => navigate('/patients')}
            rows={incompleteRows}
          />
          <OverviewListCard
            title="Nouveaux dossiers du jour"
            count={10}
            onActionClick={() => navigate('/patients')}
            rows={newDossierRows}
          />
        </div>
      )}

      {/* B3: Réceptionniste Cards + Quick Actions */}
      {activeRole === 'RECEPTIONIST' && (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <OverviewListCard
              title="Prochains arrivants"
              count={3}
              onActionClick={() => navigate('/queue')}
              rows={nextArrivalsRows}
            />
            <OverviewListCard
              title="Rappels de demain"
              count={tomorrowReminders.length}
              onActionClick={() => navigate('/followups/tomorrow')}
              rows={tomorrowRows}
            />
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <Button type="button" onClick={() => openDrawer('arrival')} className="min-w-[224px]">
              Enregistrer une arrivée
            </Button>
            <button
              type="button"
              onClick={() => openDrawer('emergency')}
              className="cursor-pointer text-[15px] font-bold leading-[22px] text-deep hover:underline"
            >
              Insérer une urgence
            </button>
          </div>
        </>
      )}

      {/* B4: Assistante Cards */}
      {activeRole === 'ASSISTANT' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <OverviewListCard
            title="Alertes médicales du jour"
            count={ASSISTANT_MEDICAL_ALERTS.length}
            onActionClick={() => navigate('/patients')}
            rows={assistantMedicalRows}
          />
          <OverviewListCard
            title="Rappels du cabinet"
            count={ASSISTANT_CABINET_REMINDERS.length}
            onActionClick={() => navigate('/stock/alerts')}
            rows={assistantCabinetRows}
          />
        </div>
      )}
    </div>
  )
}
