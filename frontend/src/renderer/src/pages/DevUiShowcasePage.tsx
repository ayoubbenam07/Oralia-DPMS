import { useState } from 'react'
import { Calendar, Search, ShieldCheck, Users } from 'lucide-react'
import { AvatarBadge } from '../components/AvatarBadge'
import { Badge } from '../components/Badge'
import { Banner } from '../components/Banner'
import { Button } from '../components/Button'
import { DatePicker, TimePicker } from '../components/DatePicker'
import { EmptyState } from '../components/EmptyState'
import { Input } from '../components/Input'
import { KpiCard } from '../components/KpiCard'
import { Pagination } from '../components/Pagination'
import { ProgressBar } from '../components/ProgressBar'
import { Select } from '../components/Select'
import { Checkbox, RadioGroup } from '../components/SelectionControls'
import { Skeleton, SkeletonCard } from '../components/Skeleton'
import { StatusBar, type StatusBarState } from '../components/StatusBar'
import { StatusPill } from '../components/StatusPill'
import { Stepper } from '../components/Stepper'
import { Table } from '../components/Table'
import { Tabs } from '../components/Tabs'
import { Toast } from '../components/Toast'
import { Toggle } from '../components/Toggle'
import { Tooltip } from '../components/Tooltip'

interface SampleRow {
  id: string
  patient: string
  motif: string
  statut: string
}

const SAMPLE_ROWS: SampleRow[] = [
  { id: '1', patient: 'Nadia Mansouri', motif: 'Consultation initiale', statut: 'Confirmé' },
  { id: '2', patient: 'Rachid Kaci', motif: 'Dévitalisation · dent 36', statut: 'Au fauteuil' },
  { id: '3', patient: 'Samir Mekki', motif: 'Contrôle', statut: 'Prévu' }
]

/**
 * Hidden dev-only showcase route (/dev/ui) for Block 1 design system primitives.
 */
export function DevUiShowcasePage(): React.JSX.Element {
  const [textVal, setTextVal] = useState('')
  const [phoneVal, setPhoneVal] = useState('0661 98 76 54')
  const [pwVal, setPwVal] = useState('Oralia2026!')
  const [selectVal, setSelectVal] = useState('consultation')
  const [dateVal, setDateVal] = useState('')
  const [timeVal, setTimeVal] = useState('')
  const [toggleVal, setToggleVal] = useState(true)
  const [checkVal, setCheckVal] = useState(true)
  const [radioVal, setRadioVal] = useState('confortable')
  const [activeTab, setActiveTab] = useState('anamnese')
  const [page, setPage] = useState(1)
  const [stepIdx, setStepIdx] = useState(1)
  const [statusState, setStatusState] = useState<StatusBarState>('normal')

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6 pb-12">
      <header className="flex flex-col gap-1">
        <p className="text-[13px] font-semibold text-deep">01 Design system · Dev only</p>
        <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Composants Oralia DPMS
        </h1>
        <p className="text-[15px] text-muted">
          Bibliothèque partagée issue des spécifications Figma (01 Design system).
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-[24px] bg-card p-6 shadow-soft">
        <h2 className="text-[20px] font-bold text-ink">Boutons & puces</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">Enregistrer</Button>
          <Button variant="secondary">Annuler</Button>
          <Button variant="ghost">Voir le dossier</Button>
          <Button variant="danger">Supprimer</Button>
          <Button loading loadingLabel="Enregistrement…">
            Enregistrer
          </Button>
          <Button disabled>Désactivé</Button>
          <Button size="sm">Petit bouton</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill tone="teal">Confirmé</StatusPill>
          <StatusPill tone="amber">Vigilance</StatusPill>
          <StatusPill tone="rose">Suspendu</StatusPill>
          <StatusPill tone="violet">Nouveau</StatusPill>
          <StatusPill tone="neutral">Neutre</StatusPill>
          <Badge tone="mint">6 en file</Badge>
          <AvatarBadge initials="AB" tone="teal" size="md" />
          <Tooltip content="Raccourci : Ctrl + K">
            <span className="rounded-[8px] bg-app px-2.5 py-1 text-[13px] font-semibold text-muted">
              Survoler pour info-bulle
            </span>
          </Tooltip>
        </div>
      </section>

      <section className="grid gap-4 rounded-[24px] bg-card p-6 shadow-soft md:grid-cols-2">
        <h2 className="text-[20px] font-bold text-ink md:col-span-2">Champs & saisies</h2>
        <Input
          label="Nom du patient"
          placeholder="Saisir un nom"
          value={textVal}
          onChange={(e) => setTextVal(e.target.value)}
        />
        <Input
          label="Téléphone"
          kind="phone"
          value={phoneVal}
          onChange={(e) => setPhoneVal(e.target.value)}
        />
        <Input
          label="Mot de passe"
          kind="password"
          value={pwVal}
          onChange={(e) => setPwVal(e.target.value)}
        />
        <Input
          label="Montant encaissé"
          suffix="DA"
          defaultValue="4 500"
          error="Montant supérieur au solde restant"
        />
        <Input
          label="Recherche"
          kind="search"
          surface="app"
          placeholder="Rechercher dans le cabinet…"
        />
        <Select
          label="Motif"
          value={selectVal}
          onChange={(e) => setSelectVal(e.target.value)}
          options={[
            { value: 'consultation', label: 'Consultation' },
            { value: 'soins', label: 'Soins conservateurs' },
            { value: 'urgence', label: 'Urgence' }
          ]}
        />
        <DatePicker label="Date manuelle (jamais suggérée)" value={dateVal} onChange={setDateVal} />
        <TimePicker label="Heure manuelle" value={timeVal} onChange={setTimeVal} />
        <Input label="Champ désactivé" disabled defaultValue="Poste PC 1" />
      </section>

      <section className="flex flex-col gap-4 rounded-[24px] bg-card p-6 shadow-soft">
        <h2 className="text-[20px] font-bold text-ink">
          Interrupteurs, sélections, onglets & étapes
        </h2>
        <div className="flex flex-wrap items-center gap-4">
          <Toggle checked={toggleVal} onChange={setToggleVal} label="Consentement Oralia" />
          <Toggle checked={false} onChange={() => undefined} disabled label="Option verrouillée" />
          <Checkbox
            checked={checkVal}
            onChange={setCheckVal}
            label="Patient prévenu par téléphone"
          />
        </div>
        <RadioGroup
          name="density-demo"
          label="Densité d’affichage"
          orientation="horizontal"
          value={radioVal}
          onChange={setRadioVal}
          options={[
            { value: 'confortable', label: 'Confortable' },
            { value: 'compacte', label: 'Compacte' }
          ]}
        />
        <Tabs
          activeId={activeTab}
          onChange={setActiveTab}
          items={[
            { id: 'resume', label: 'Résumé' },
            { id: 'anamnese', label: 'Anamnèse', badge: 2 },
            { id: 'plans', label: 'Plans & devis' },
            { id: 'locked', label: 'Archives', disabled: true }
          ]}
        />
        <Stepper
          currentStepIndex={stepIdx}
          onStepClick={setStepIdx}
          steps={[
            { id: '1', label: 'Barre latérale' },
            { id: '2', label: 'File d’attente' },
            { id: '3', label: 'Agenda manuel' },
            { id: '4', label: 'Recherche Ctrl+K' }
          ]}
        />
        <ProgressBar label="Avancement du plan" value={65} showValue />
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <KpiCard
          icon={<Users className="size-4" />}
          label="Patients du jour"
          value="24"
          variation="+41,7 % nouveaux"
        />
        <KpiCard
          icon={<Calendar className="size-4" />}
          label="En salle d’attente"
          value="6"
          variation="≈ 18 min"
        />
        <KpiCard
          icon={<ShieldCheck className="size-4" />}
          label="Stérilisation"
          value="100 %"
          variation="Conforme"
        />
      </section>

      <section className="flex flex-col gap-3 rounded-[24px] bg-card p-6 shadow-soft">
        <h2 className="text-[20px] font-bold text-ink">Bannières & notifications</h2>
        <Banner
          variant="medical"
          title="Anamnèse · Hypertension"
          detail="Rachid Kaci · Patient à risque"
        />
        <Banner
          variant="warning"
          title="Sauvegarde locale en attente"
          detail="Vérifiez la dernière copie avant fermeture."
        />
        <Banner
          variant="info"
          title="Patient de passage"
          detail="Dossier simplifié créé pour la consultation du jour."
        />
        <div className="grid gap-3 md:grid-cols-3">
          <Toast
            variant="success"
            title="Séance enregistrée"
            detail="Annuler · 10 secondes"
            actionLabel="Annuler"
            onAction={() => undefined}
          />
          <Toast
            variant="error"
            title="Échec d’enregistrement"
            detail="Le poste local n’a pas répondu."
          />
          <Toast variant="info" title="Synchronisation active" detail="PC 1 et PC 2 reliés." />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <EmptyState
          variant="empty"
          title="Aucun patient en attente"
          description="Les prochaines arrivées apparaîtront dans cette liste."
          icon={<Search className="size-5" />}
        />
        <EmptyState
          variant="error"
          title="Impossible de charger la file"
          description="Vérifiez la connexion locale, puis réessayez."
          action={
            <Button size="sm" variant="secondary">
              Réessayer
            </Button>
          }
        />
        <EmptyState
          variant="forbidden"
          title="Accès réservé à votre rôle"
          description="Retournez à l’accueil ou contactez le Dentiste."
        />
        <EmptyState
          variant="loading"
          title="Chargement de la file"
          description="Le poste récupère les dernières données locales."
        />
        <SkeletonCard />
        <div className="rounded-[24px] bg-card p-6 shadow-soft">
          <Skeleton lines={3} />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <Table
          rows={SAMPLE_ROWS}
          rowKey={(r) => r.id}
          columns={[
            { key: 'patient', header: 'Patient', render: (r) => r.patient },
            { key: 'motif', header: 'Motif', render: (r) => r.motif },
            {
              key: 'statut',
              header: 'Statut',
              render: (r) => <StatusPill tone="teal">{r.statut}</StatusPill>
            }
          ]}
        />
        <Pagination page={page} totalPages={3} totalItems={24} onPageChange={setPage} />
      </section>

      <section className="flex flex-col gap-3 rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[20px] font-bold text-ink">Barre d’état (4 états)</h2>
          <div className="flex flex-wrap gap-2">
            {(['normal', 'offline', 'save-error', 'backup-late'] as StatusBarState[]).map((s) => (
              <Button
                key={s}
                size="sm"
                variant={statusState === s ? 'primary' : 'secondary'}
                onClick={() => setStatusState(s)}
              >
                {s}
              </Button>
            ))}
          </div>
        </div>
        <div className="overflow-hidden rounded-[12px] border border-border">
          <StatusBar
            state={statusState}
            syncPeer="PC 2"
            onToggleOffline={() => setStatusState(statusState === 'offline' ? 'normal' : 'offline')}
            onRetrySave={() => setStatusState('normal')}
            onVerifyBackup={() => setStatusState('normal')}
          />
        </div>
      </section>
    </div>
  )
}
