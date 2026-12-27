import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import { Button } from '../../components/Button'
import { useClinicStore } from '../../hooks/useClinicStore'

const FALLBACK_SHIFTED_PATIENTS = [
  { id: 'q-nadia', name: 'Nadia Mansouri', updatedWait: '≈ 36 min' },
  { id: 'q-lina', name: 'Lina Boudiaf', updatedWait: '≈ 54 min' },
  { id: 'q-amine', name: 'Amine Hamidi', updatedWait: '≈ 72 min' },
  { id: 'q-sofia', name: 'Sofia Amrani', updatedWait: '≈ 90 min' }
]

export function EmergencyConfirmedPage(): React.JSX.Element {
  const { queue, emergencyConfirm, markEmergencyPatientNotified, showToast } = useClinicStore()
  const navigate = useNavigate()

  const notifiedIds = emergencyConfirm?.notifiedIds ?? []

  const shiftedRows = useMemo(() => {
    const nonEmergency = queue
      .filter((item) => !item.isEmergency)
      .slice(0, 5)
      .map((item, idx) => ({
        id: item.id,
        name: item.fullName,
        updatedWait:
          item.waitLabel && item.waitLabel !== 'Prête' ? item.waitLabel : `≈ ${(idx + 2) * 18} min`
      }))
    return nonEmergency.length > 0 ? nonEmergency : FALLBACK_SHIFTED_PATIENTS
  }, [queue])

  const allNotified =
    shiftedRows.length > 0 && shiftedRows.every((row) => notifiedIds.includes(row.id))

  const handleNotifyAll = (): void => {
    shiftedRows.forEach((row) => markEmergencyPatientNotified(row.id))
    showToast('Tous les patients décalés ont été marqués comme prévenus.')
  }

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Urgence insérée
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            {emergencyConfirm?.patientName ? `${emergencyConfirm.patientName} · ` : ''}
            Priorité de passage confirmée par Dr. Benali.
          </p>
        </div>

        <Button type="button" variant="secondary" onClick={() => navigate('/queue')}>
          <ArrowLeft className="size-4" />
          Retour à la file
        </Button>
      </div>

      {/* Amber Notification Banner */}
      <div className="rounded-[18px] bg-amber px-6 py-4 text-[15px] font-bold leading-[22px] text-amber-text">
        Les autres patients ont été décalés de ~18 min — prévenir à l’accueil.
      </div>

      {/* Patients to Notify Table */}
      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">Patients à prévenir</h2>
          {!allNotified && (
            <button
              type="button"
              onClick={handleNotifyAll}
              className="cursor-pointer text-[13px] font-bold text-deep hover:underline"
            >
              Tout marquer prévenu
            </button>
          )}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-[13px] font-semibold text-muted">
                <th className="py-3 pr-4">Patient</th>
                <th className="py-3 pr-4">Attente mise à jour</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[15px]">
              {shiftedRows.map((row) => {
                const isDone = notifiedIds.includes(row.id)
                return (
                  <tr key={row.id}>
                    <td className="py-3.5 pr-4 font-semibold text-ink">{row.name}</td>
                    <td className="py-3.5 pr-4 font-medium text-muted">{row.updatedWait}</td>
                    <td className="py-3.5 text-right">
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-deep">
                          <Check className="size-4" />
                          Prévenu
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            markEmergencyPatientNotified(row.id)
                            showToast(`${row.name} prévenu(e) du décalage.`)
                          }}
                          className="cursor-pointer text-[14px] font-bold text-deep hover:underline"
                        >
                          Prévenir
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
