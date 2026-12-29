import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarPlus, Phone, Search, UserRound } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_FOLLOW_UP_PATIENTS, LOST_TO_FOLLOW_UP_TOTAL } from '../../data/remindersMockData'
import { useClinicStore } from '../../hooks/useClinicStore'
import type { FollowUpPatient, FollowUpStatus } from '../../types/reminders'
import { RemindersTabs } from './RemindersTabs'

const STATUS_FILTERS: Array<{ value: 'ALL' | FollowUpStatus; label: string }> = [
  { value: 'ALL', label: 'Tous' },
  { value: 'TO_CONTACT', label: 'À contacter' },
  { value: 'CALLED', label: 'Appelés' },
  { value: 'APPOINTMENT_PROPOSED', label: 'RDV proposé' }
]

export function FollowUpsPage(): React.JSX.Element {
  const navigate = useNavigate()
  const { openDrawer } = useClinicStore()
  const [patients, setPatients] = useState<FollowUpPatient[]>(INITIAL_FOLLOW_UP_PATIENTS)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | FollowUpStatus>('ALL')
  const [selectedPatient, setSelectedPatient] = useState<FollowUpPatient | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const filteredPatients = useMemo(() => {
    const query = search.trim().toLowerCase()
    return patients.filter((row) => {
      if (statusFilter !== 'ALL' && row.status !== statusFilter) return false
      if (!query) return true
      return (
        row.patientName.toLowerCase().includes(query) ||
        row.treatmentLabel.toLowerCase().includes(query) ||
        row.phone.toLowerCase().includes(query)
      )
    })
  }, [patients, search, statusFilter])

  const pendingCount = patients.filter((p) => p.status === 'TO_CONTACT').length

  function updateStatus(id: string, status: FollowUpStatus, message: string): void {
    setPatients((prev) => prev.map((row) => (row.id === id ? { ...row, status } : row)))
    setNotice(message)
  }

  function handleCall(row: FollowUpPatient): void {
    updateStatus(row.id, 'CALLED', `Appel consigné pour ${row.patientName} (${row.phone}).`)
  }

  function handleProposeAppointment(row: FollowUpPatient): void {
    updateStatus(
      row.id,
      'APPOINTMENT_PROPOSED',
      `Demande de rendez-vous préparée pour ${row.patientName}.`
    )
    openDrawer('new-appointment')
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Patients à relancer
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Reprenez contact sans proposer de date ni d’heure.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatusPill tone="amber">{LOST_TO_FOLLOW_UP_TOTAL} patients perdus de vue</StatusPill>
            <StatusPill tone="teal">{pendingCount} à contacter maintenant</StatusPill>
          </div>
        </div>

        <Button type="button" variant="secondary" onClick={() => navigate('/followups/tomorrow')}>
          Rappels de demain
        </Button>
      </div>

      <RemindersTabs />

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

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">Reprise de contact</h2>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un patient…"
                className="h-[38px] w-[240px] rounded-[12px] border border-border bg-app pl-9 pr-3 text-[14px] text-ink outline-none placeholder:text-muted focus:border-deep"
              />
            </div>

            <div className="flex items-center gap-1 rounded-[12px] bg-app p-1">
              {STATUS_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setStatusFilter(filter.value)}
                  className={[
                    'cursor-pointer rounded-[9px] px-3 py-1.5 text-[13px] font-semibold transition-colors',
                    statusFilter === filter.value
                      ? 'bg-card text-deep shadow-xs'
                      : 'text-muted hover:text-ink'
                  ].join(' ')}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Patient</th>
                <th className="py-3 pr-4">Dernière visite</th>
                <th className="py-3 pr-4">Suivi</th>
                <th className="py-3 pr-4">Contact</th>
                <th className="py-3 text-right">Rendez-vous</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {filteredPatients.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[14px] text-muted">
                    Aucun patient ne correspond à votre filtre.
                  </td>
                </tr>
              ) : (
                filteredPatients.map((row) => (
                  <tr key={row.id}>
                    <td className="py-3.5 pr-4">
                      <div className="font-semibold text-ink">{row.patientName}</div>
                      <div className="text-[13px] text-muted tabular-nums">{row.phone}</div>
                    </td>
                    <td className="py-3.5 pr-4 text-ink tabular-nums">
                      {row.lastVisitDate} · {row.elapsedLabel}
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-ink">{row.treatmentLabel}</span>
                        {row.isSuspended && <StatusPill tone="amber">Suspendu</StatusPill>}
                        {row.status === 'CALLED' && <StatusPill tone="teal">Appelé</StatusPill>}
                        {row.status === 'APPOINTMENT_PROPOSED' && (
                          <StatusPill tone="violet">RDV proposé</StatusPill>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      {row.isSuspended ? (
                        <button
                          type="button"
                          onClick={() => setSelectedPatient(row)}
                          className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-deep hover:underline"
                        >
                          <UserRound className="size-4" />
                          Voir le dossier
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleCall(row)}
                          className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-deep hover:underline"
                        >
                          <Phone className="size-4" />
                          Appeler
                        </button>
                      )}
                    </td>
                    <td className="py-3.5 text-right">
                      {row.isSuspended ? (
                        <span className="text-muted">—</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleProposeAppointment(row)}
                          className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-deep hover:underline"
                        >
                          <CalendarPlus className="size-4" />
                          Proposer un RDV
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ModalDialog open={selectedPatient !== null} onClose={() => setSelectedPatient(null)}>
        {selectedPatient && (
          <div className="p-6">
            <h3 className="text-[20px] font-bold leading-[28px] text-ink">
              Dossier · {selectedPatient.patientName}
            </h3>
            <p className="mt-1 text-[14px] text-muted">
              Vérifiez le motif médical avant toute reprise de contact.
            </p>

            <div className="mt-5 space-y-3 text-[14px]">
              <div className="flex items-center justify-between rounded-[14px] bg-app px-4 py-3">
                <span className="text-muted">Téléphone</span>
                <span className="font-semibold text-ink tabular-nums">{selectedPatient.phone}</span>
              </div>
              <div className="flex items-center justify-between rounded-[14px] bg-app px-4 py-3">
                <span className="text-muted">Dernière visite</span>
                <span className="font-semibold text-ink">
                  {selectedPatient.lastVisitDate} · {selectedPatient.elapsedLabel}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-[14px] bg-app px-4 py-3">
                <span className="text-muted">Traitement</span>
                <span className="font-semibold text-ink">{selectedPatient.treatmentLabel}</span>
              </div>
              {selectedPatient.isSuspended && (
                <div className="rounded-[14px] bg-amber px-4 py-3 text-[13px] font-semibold text-amber-text">
                  Traitement suspendu : aucun rendez-vous automatique ne doit être proposé sans avis
                  du dentiste.
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setSelectedPatient(null)}>
                Fermer
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setSelectedPatient(null)
                  navigate('/patients')
                }}
              >
                Ouvrir Patients
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  )
}
