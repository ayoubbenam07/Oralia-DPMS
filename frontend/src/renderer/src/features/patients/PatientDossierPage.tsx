import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ChevronDown,
  CreditCard,
  Eye,
  Printer,
  ShieldAlert,
  Stethoscope
} from 'lucide-react'
import {
  addClinicalHistoryEntry,
  addCommunication,
  addFamilyLink,
  addImagingItem,
  addPatientDocument,
  getPatientById,
  listPatients,
  setPatientStatus,
  updatePatientAnamnesis,
  updatePerioChart,
  updateToothRecord,
  upsertNoteTask
} from '../../api/patients.api'
import { AvatarBadge } from '../../components/AvatarBadge'
import { Banner } from '../../components/Banner'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { SkeletonCard } from '../../components/Skeleton'
import { StatusPill } from '../../components/StatusPill'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import type { PatientRecord, ToothRecord } from '../../types/patients'
import { AnamnesisTab } from './AnamnesisTab'
import {
  ClinicalHistoryTab,
  CommunicationsTab,
  DocumentsTab,
  FamilyTab,
  ImagingTab,
  NotesTasksTab
} from './DossierSecondaryTabs'
import { OdontogramTab } from './OdontogramTab'
import { PatientPrintModal, type PrintTemplateKind } from './PatientPrintModal'
import { PerioChartTab } from './PerioChartTab'
import { PrescriptionsTab } from '../prescriptions/PrescriptionsTab'

type DossierTabId =
  | 'summary'
  | 'anamnesis'
  | 'odontogram'
  | 'perio'
  | 'plans'
  | 'history'
  | 'imaging'
  | 'documents'
  | 'payments'
  | 'prescriptions'
  | 'communications'
  | 'notes'
  | 'family'

export function PatientDossierPage(): React.JSX.Element {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { showToast } = useClinicStore()

  const role = user?.role ?? 'DENTIST'
  const isReceptionist = role === 'RECEPTIONIST'
  const isAssistant = role === 'ASSISTANT'
  const isDentist = role === 'DENTIST'
  const isInformaticienne = role === 'INFORMATICIENNE'
  const clinicalReadOnly = isAssistant || isReceptionist

  const [activeTab, setActiveTab] = useState<DossierTabId>('summary')
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)
  const [printTemplate, setPrintTemplate] = useState<PrintTemplateKind | null>(null)

  const { data: patient, isLoading } = useQuery({
    queryKey: ['patient', id],
    queryFn: () => getPatientById(id),
    enabled: Boolean(id)
  })

  const { data: allPatients = [] } = useQuery({
    queryKey: ['patients', 'all'],
    queryFn: () => listPatients({ status: 'ALL' })
  })

  const invalidatePatient = (): void => {
    void queryClient.invalidateQueries({ queryKey: ['patient', id] })
    void queryClient.invalidateQueries({ queryKey: ['patients'] })
  }

  const archiveMutation = useMutation({
    mutationFn: (status: 'ACTIVE' | 'ARCHIVED') => setPatientStatus(id, status),
    onSuccess: (updated) => {
      invalidatePatient()
      showToast({
        title:
          updated.status === 'ARCHIVED'
            ? `Dossier ${updated.fullName} archivé`
            : `Dossier ${updated.fullName} réactivé`,
        variant: 'info'
      })
    }
  })

  const visibleTabs = useMemo(() => {
    const allTabs: Array<{
      id: DossierTabId
      label: string
      roles: string[]
      secondary?: boolean
    }> = [
      {
        id: 'summary',
        label: 'Résumé',
        roles: ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST', 'ASSISTANT']
      },
      {
        id: 'anamnesis',
        label: 'Anamnèse',
        roles: ['DENTIST', 'INFORMATICIENNE', 'ASSISTANT']
      },
      {
        id: 'odontogram',
        label: 'Odontogramme',
        roles: ['DENTIST', 'INFORMATICIENNE', 'ASSISTANT']
      },
      {
        id: 'perio',
        label: 'Paro',
        roles: ['DENTIST', 'INFORMATICIENNE']
      },
      {
        id: 'plans',
        label: 'Devis',
        roles: ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST']
      },
      {
        id: 'history',
        label: 'Historique',
        roles: ['DENTIST', 'INFORMATICIENNE', 'ASSISTANT']
      },
      {
        id: 'imaging',
        label: 'Imagerie',
        roles: ['DENTIST', 'INFORMATICIENNE', 'ASSISTANT']
      },
      {
        id: 'prescriptions',
        label: 'Ordonnances',
        roles: ['DENTIST', 'INFORMATICIENNE']
      },
      {
        id: 'payments',
        label: 'Paiements',
        roles: ['DENTIST', 'RECEPTIONIST']
      },
      {
        id: 'documents',
        label: 'Documents',
        roles: ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'],
        secondary: true
      },
      {
        id: 'communications',
        label: 'Communications',
        roles: ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'],
        secondary: true
      },
      {
        id: 'notes',
        label: 'Notes & tâches',
        roles: ['DENTIST', 'INFORMATICIENNE', 'ASSISTANT'],
        secondary: true
      },
      {
        id: 'family',
        label: 'Famille',
        roles: ['DENTIST', 'INFORMATICIENNE'],
        secondary: true
      }
    ]
    return allTabs.filter((t) => t.roles.includes(role))
  }, [role])

  const primaryTabs = useMemo(
    () => visibleTabs.filter((t) => !t.secondary),
    [visibleTabs]
  )
  const secondaryTabs = useMemo(
    () => visibleTabs.filter((t) => t.secondary),
    [visibleTabs]
  )
  const activeSecondary = secondaryTabs.find((t) => t.id === activeTab)

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1128px] space-y-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="mx-auto max-w-[1128px] rounded-[24px] bg-card p-8 shadow-soft">
        <EmptyState
          title="Dossier patient introuvable"
          description="Ce dossier n’existe pas ou a été fusionné."
          action={
            <Button onClick={() => navigate('/patients')}>Retour aux patients</Button>
          }
        />
      </div>
    )
  }

  const startFastVisit = (): void => {
    navigate('/fast-visit')
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-5 pb-8">
      {/* Top Bar + Patient Identity (Compact unified header) */}
      <div className="flex flex-col gap-3.5 rounded-[16px] border border-border bg-card p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => navigate('/patients')}
              className="inline-flex size-9 items-center justify-center rounded-[10px] border border-border bg-app text-ink transition-colors hover:bg-tint hover:text-deep"
              title="Retour à la liste des patients"
            >
              <ArrowLeft className="size-4" />
            </button>
            <AvatarBadge
              initials={`${patient.firstName[0] ?? ''}${patient.surname[0] ?? ''}`.toUpperCase()}
              size="md"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[22px] font-bold leading-[28px] text-ink">
                  {patient.fullName}
                </h1>
                <span className="rounded-md bg-app px-2 py-0.5 font-mono text-[12px] font-semibold text-muted">
                  {patient.dossierId}
                </span>
                {patient.isNewPatient && <StatusPill tone="violet">Nouveau</StatusPill>}
                {patient.status === 'ARCHIVED' && <StatusPill tone="neutral">Archivé</StatusPill>}
              </div>
              <div className="mt-0.5 text-[13px] text-muted">
                {patient.age} ans · {patient.telephone} · {patient.commune} · Dernière visite :{' '}
                {patient.lastVisitAt}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(isDentist || isReceptionist) && (
              <div className="mr-1 rounded-[10px] bg-app px-3.5 py-1.5 text-right">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Solde
                </div>
                <div className="text-[15px] font-bold text-ink">
                  {patient.remainingBalanceDA.toLocaleString('fr-FR')} DA
                </div>
              </div>
            )}

            {(isDentist || isInformaticienne) && (
              <>
                <Button size="sm" onClick={startFastVisit}>
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Stethoscope className="size-4 shrink-0" />
                    Visite rapide
                  </span>
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setPrintTemplate('FICHE_PATIENT')}
                >
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Printer className="size-4 shrink-0" />
                    Imprimer
                  </span>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={archiveMutation.isPending}
                  onClick={() =>
                    archiveMutation.mutate(
                      patient.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'
                    )
                  }
                >
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Archive className="size-4 shrink-0" />
                    {patient.status === 'ACTIVE' ? 'Archiver' : 'Réactiver'}
                  </span>
                </Button>
              </>
            )}
          </div>
        </div>

        {(patient.allergies.length > 0 || patient.anamnesis.isTreatmentSuspended) && (
          <div className="flex flex-wrap gap-2 border-t border-border pt-3">
            {patient.allergies.map((a) => (
              <StatusPill key={a.id} tone="rose">
                <AlertTriangle className="mr-1 inline size-3" />
                Allergie : {a.substance}
              </StatusPill>
            ))}
            {patient.anamnesis.isTreatmentSuspended && (
              <StatusPill tone="rose">
                <ShieldAlert className="mr-1 inline size-3" />
                Soins suspendus
              </StatusPill>
            )}
          </div>
        )}

        {/* Clean single-row tabs without scrollbar + Plus menu */}
        <div className="-mx-5 -mb-5 flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 pt-0.5">
          <div className="flex flex-wrap items-center gap-1">
            {primaryTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id)
                  setMoreMenuOpen(false)
                }}
                className={`border-b-2 px-3 py-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'border-deep text-deep'
                    : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}

            {secondaryTabs.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMoreMenuOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1 border-b-2 px-3 py-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                    activeSecondary
                      ? 'border-deep text-deep'
                      : 'border-transparent text-muted hover:text-ink'
                  }`}
                >
                  <span>{activeSecondary ? activeSecondary.label : 'Plus'}</span>
                  <ChevronDown className="size-3.5 shrink-0" />
                </button>

                {moreMenuOpen && (
                  <div className="absolute top-full left-0 z-30 mt-1 min-w-[180px] rounded-[14px] border border-border bg-card p-1.5 shadow-card">
                    {secondaryTabs.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id)
                          setMoreMenuOpen(false)
                        }}
                        className={`flex w-full items-center rounded-[10px] px-3 py-2 text-left text-[13px] font-semibold transition-colors ${
                          activeTab === tab.id
                            ? 'bg-tint text-deep'
                            : 'text-ink hover:bg-app'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* E20: Receptionist restriction banner */}
      {isReceptionist && (
        <Banner
          variant="info"
          title="Dossier côté accueil"
          detail="Vous consultez les coordonnées, devis, paiements et communications. Les données cliniques et l’anamnèse détaillée sont réservées à l’équipe soignante."
        />
      )}

      {/* E21: Assistant read-only banner */}
      {isAssistant && (
        <Banner
          variant="info"
          title="Dossier en lecture seule"
          detail="Mode Assistante : consultation du résumé clinique, de l’anamnèse, de l’odontogramme et de l’imagerie sans modification financière ou prescription."
        />
      )}

      {/* Active Tab Content (Bento Grid with Negative Space) */}
      {activeTab === 'summary' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="flex flex-col gap-4 rounded-[16px] border border-border bg-card p-5 shadow-soft lg:col-span-8">
            <h2 className="text-[16px] font-bold text-ink">
              {isReceptionist ? 'Synthèse accueil' : 'Résumé du dossier'}
            </h2>
            <div className="grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
              <div className="rounded-[12px] bg-app/70 px-3.5 py-3">
                <div className="text-[11px] text-muted">Téléphone</div>
                <div className="mt-1 font-semibold text-ink">{patient.telephone}</div>
              </div>
              <div className="rounded-[12px] bg-app/70 px-3.5 py-3">
                <div className="text-[11px] text-muted">Prochain RDV</div>
                <div className="mt-1 font-semibold text-ink">
                  {patient.nextAppointmentAt ?? 'À planifier'}
                </div>
              </div>
              <div className="rounded-[12px] bg-app/70 px-3.5 py-3">
                <div className="text-[11px] text-muted">Consentement</div>
                <div className="mt-1 font-semibold text-ink">
                  {patient.oraliaConsent ? 'Signé' : 'Non signé'}
                </div>
              </div>
              <div className="rounded-[12px] bg-app/70 px-3.5 py-3">
                <div className="text-[11px] text-muted">Commune</div>
                <div className="mt-1 font-semibold text-ink">{patient.commune}</div>
              </div>
            </div>

            {!isReceptionist && (
              <div className="rounded-[12px] border border-border bg-app/40 px-4 py-3">
                <div className="text-[12px] font-bold text-ink">Vigilance médicale</div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  {patient.anamnesis.otherConditions ||
                    'Aucune pathologie majeure signalée dans l’anamnèse.'}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 rounded-[16px] border border-border bg-card p-5 shadow-soft lg:col-span-4">
            <h3 className="text-[15px] font-bold text-ink">Actions rapides</h3>
            <div className="flex flex-col gap-2">
              {!isReceptionist && (
                <Button size="sm" variant="secondary" onClick={() => setActiveTab('odontogram')}>
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Eye className="size-3.5 shrink-0" />
                    Odontogramme FDI
                  </span>
                </Button>
              )}
              {(isDentist || isInformaticienne) && (
                <Button size="sm" variant="secondary" onClick={() => setActiveTab('prescriptions')}>
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Printer className="size-3.5 shrink-0" />
                    Nouvelle ordonnance
                  </span>
                </Button>
              )}
              {(isDentist || isReceptionist) && (
                <Button size="sm" variant="secondary" onClick={() => navigate('/payments')}>
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <CreditCard className="size-3.5 shrink-0" />
                    Encaisser un versement
                  </span>
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setPrintTemplate('ATTESTATION_PRESENCE')}
              >
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Printer className="size-3.5 shrink-0" />
                  Attestation de présence
                </span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'anamnesis' && !isReceptionist && (
        <AnamnesisTab
          anamnesis={patient.anamnesis}
          allergies={patient.allergies}
          readOnly={clinicalReadOnly}
          canSuspendTreatment={isDentist}
          staffName={user?.fullName ?? 'Cabinet'}
          onSave={async (anamnesis, allergies) => {
            const previous = queryClient.getQueryData<PatientRecord>(['patient', id])
            queryClient.setQueryData<PatientRecord>(['patient', id], (old) =>
              old ? { ...old, anamnesis, allergies } : old
            )
            showToast({ title: 'Anamnèse mise à jour', variant: 'success' })
            try {
              await updatePatientAnamnesis(patient.id, anamnesis, allergies)
              void queryClient.invalidateQueries({ queryKey: ['patients'] })
            } catch {
              if (previous) queryClient.setQueryData(['patient', id], previous)
              showToast({ title: 'Erreur de synchronisation serveur', variant: 'error' })
            }
          }}
        />
      )}

      {activeTab === 'odontogram' && !isReceptionist && (
        <OdontogramTab
          odontogram={patient.odontogram}
          readOnly={clinicalReadOnly}
          onSaveTooth={async (tooth: ToothRecord) => {
            const previous = queryClient.getQueryData<PatientRecord>(['patient', id])
            queryClient.setQueryData<PatientRecord>(['patient', id], (old) =>
              old
                ? {
                    ...old,
                    odontogram: old.odontogram.map((t) =>
                      t.fdi === tooth.fdi ? tooth : t
                    )
                  }
                : old
            )
            try {
              await updateToothRecord(patient.id, tooth)
            } catch {
              if (previous) queryClient.setQueryData(['patient', id], previous)
              showToast({
                title: `Erreur lors de l’enregistrement de la dent ${tooth.fdi}`,
                variant: 'error'
              })
            }
          }}
        />
      )}

      {activeTab === 'perio' && (isDentist || isInformaticienne) && (
        <PerioChartTab
          perioChart={patient.perioChart}
          readOnly={false}
          onSavePerio={async (records) => {
            const previous = queryClient.getQueryData<PatientRecord>(['patient', id])
            queryClient.setQueryData<PatientRecord>(['patient', id], (old) =>
              old ? { ...old, perioChart: records } : old
            )
            showToast({ title: 'Charting parodontal enregistré', variant: 'success' })
            try {
              await updatePerioChart(patient.id, records)
            } catch {
              if (previous) queryClient.setQueryData(['patient', id], previous)
              showToast({ title: 'Erreur de synchronisation serveur', variant: 'error' })
            }
          }}
        />
      )}

      {activeTab === 'plans' && !isAssistant && (
        <div className="flex flex-col gap-3 rounded-[16px] border border-border bg-card p-4 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-bold text-ink">
                Plans de traitement et devis
              </h2>
              <p className="text-[13px] text-muted">
                Total convenu : {patient.totalAgreedDA.toLocaleString('fr-FR')} DA · Payé :{' '}
                {patient.totalPaidDA.toLocaleString('fr-FR')} DA
              </p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => setPrintTemplate('DEVIS')}>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Printer className="size-3.5 shrink-0" />
                  Imprimer le devis
                </span>
              </Button>
              <Button size="sm" onClick={() => navigate('/plans')}>
                Ouvrir Plans & devis
              </Button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && !isReceptionist && (
        <ClinicalHistoryTab
          history={patient.clinicalHistory}
          readOnly={clinicalReadOnly}
          onAddEntry={async (entry) => {
            await addClinicalHistoryEntry(patient.id, entry)
            invalidatePatient()
            showToast({ title: 'Acte ajouté à l’historique', variant: 'success' })
          }}
        />
      )}

      {activeTab === 'imaging' && !isReceptionist && (
        <ImagingTab
          imaging={patient.imaging}
          readOnly={clinicalReadOnly}
          staffName={user?.fullName ?? 'Cabinet'}
          onAddImaging={async (item) => {
            await addImagingItem(patient.id, item)
            invalidatePatient()
            showToast({ title: 'Cliché ajouté au dossier', variant: 'success' })
          }}
        />
      )}

      {activeTab === 'documents' && !isAssistant && (
        <DocumentsTab
          documents={patient.documents}
          readOnly={isReceptionist}
          staffName={user?.fullName ?? 'Cabinet'}
          onAddDocument={async (doc) => {
            await addPatientDocument(patient.id, doc)
            invalidatePatient()
            showToast({ title: 'Document archivé', variant: 'success' })
          }}
          onPrintTemplate={(tpl) => setPrintTemplate(tpl)}
        />
      )}

      {activeTab === 'payments' && (isDentist || isReceptionist) && (
        <div className="flex flex-col gap-3 rounded-[16px] border border-border bg-card p-4 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-bold text-ink">Paiements du dossier</h2>
              <p className="text-[13px] text-muted">
                Solde restant : {patient.remainingBalanceDA.toLocaleString('fr-FR')} DA
              </p>
            </div>
            <Button size="sm" onClick={() => navigate('/payments')}>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <CreditCard className="size-3.5 shrink-0" />
                Encaisser / Voir reçus
              </span>
            </Button>
          </div>
        </div>
      )}

      {activeTab === 'prescriptions' && (isDentist || isInformaticienne) && (
        <PrescriptionsTab
          patient={patient}
          isDentist={isDentist}
          staffName={user?.fullName ?? 'Cabinet'}
        />
      )}

      {activeTab === 'communications' && !isAssistant && (
        <CommunicationsTab
          communications={patient.communications}
          staffName={user?.fullName ?? 'Cabinet'}
          onSend={async (comm) => {
            await addCommunication(patient.id, comm)
            invalidatePatient()
            showToast({ title: 'Communication enregistrée', variant: 'success' })
          }}
        />
      )}

      {activeTab === 'notes' && !isReceptionist && (
        <NotesTasksTab
          notesTasks={patient.notesTasks}
          staffName={user?.fullName ?? 'Cabinet'}
          onUpsert={async (item) => {
            await upsertNoteTask(patient.id, item)
            invalidatePatient()
          }}
        />
      )}

      {activeTab === 'family' && (isDentist || isInformaticienne) && (
        <FamilyTab
          patient={patient}
          allPatients={allPatients}
          readOnly={false}
          onAddLink={async (link) => {
            await addFamilyLink(patient.id, link)
            invalidatePatient()
            showToast({ title: 'Proche lié au dossier', variant: 'success' })
          }}
        />
      )}

      <PatientPrintModal
        open={printTemplate !== null}
        template={printTemplate ?? 'FICHE_PATIENT'}
        patient={patient}
        onClose={() => setPrintTemplate(null)}
      />
    </div>
  )
}
