import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { useClinicStore } from '../../hooks/useClinicStore'

export function AppointmentConflictPage(): React.JSX.Element {
  const { appointmentConflict, openAppointmentDrawer } = useClinicStore()
  const navigate = useNavigate()

  const conflict = appointmentConflict ?? {
    patientName: 'Lina Aït Ali',
    phone: '0661 38 29 47',
    dateInput: '26/11/2026',
    timeInput: '09:30',
    shift: 'MORNING_4H' as const,
    planLabel: 'Soins conservateurs · séance 1/3',
    conflictingPatientName: 'Fatiha Bensalem',
    isNewPatient: false
  }

  const handleModifyEntry = (): void => {
    navigate('/agenda')
    openAppointmentDrawer({
      patientName: conflict.patientName,
      phone: conflict.phone,
      planLabel: conflict.planLabel,
      prefillDate: conflict.dateInput,
      prefillTime: conflict.timeInput,
      prefillShift: conflict.shift,
      isNewPatient: conflict.isNewPatient
    })
  }

  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-6">
      <div>
        <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
          Ce créneau est déjà pris
        </h1>
        <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
          La date ci-dessous a été saisie manuellement.
        </p>
      </div>

      <section className="flex max-w-[560px] flex-col gap-5 rounded-[24px] bg-card p-6 shadow-soft">
        <h2 className="text-[22px] font-bold leading-[28px] text-ink">{conflict.patientName}</h2>

        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-muted">Date saisie</span>
          <div className="flex h-[44px] items-center rounded-[10px] bg-app px-3.5 text-[15px] font-medium text-ink tabular-nums">
            {conflict.dateInput}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-muted">Heure saisie</span>
          <div className="flex min-h-[44px] items-center rounded-[10px] bg-rose px-3.5 py-2.5 text-[15px] font-medium text-red-text">
            {conflict.timeInput} · Ce créneau est occupé par {conflict.conflictingPatientName}.
          </div>
        </div>

        <p className="text-[14px] text-muted">
          Modifiez l’heure ou la date indiquée par le dentiste.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="button" onClick={handleModifyEntry} className="min-w-[180px]">
            Modifier ma saisie
          </Button>
          <Button type="button" variant="ghost" onClick={() => navigate('/agenda')}>
            Revenir à l’agenda
          </Button>
        </div>
      </section>
    </div>
  )
}
