import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { DatePicker, TimePicker } from '../../components/DatePicker'
import { Select } from '../../components/Select'
import { Checkbox } from '../../components/SelectionControls'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { AGENDA_PATIENT_OPTIONS } from '../../data/clinicMockData'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import type { AgendaAppointment, AppointmentShift } from '../../types/clinic'
import {
  formatIsoLongFr,
  validateManualBookingDate,
  validateManualTime
} from '../appointments/calendarUtils'
import { useCreateStaffBookingMutation } from '../appointments/useAppointmentQueries'

export function AppointmentDrawer(): React.JSX.Element {
  const { persona } = useAuth()
  const {
    activeDrawer,
    closeDrawer,
    closures,
    appointmentDrawerContext,
    createManualAppointment,
    showToast
  } = useClinicStore()
  const navigate = useNavigate()
  const createBookingMutation = useCreateStaffBookingMutation()

  const [patient, setPatient] = useState('Lina Aït Ali')
  const [phone, setPhone] = useState('0661 38 29 47')
  const [date, setDate] = useState('')
  const [period, setPeriod] = useState<AppointmentShift | ''>('')
  const [time, setTime] = useState('')
  const [plan, setPlan] = useState('Soins conservateurs · séance 1/3')
  const [isNewPatient, setIsNewPatient] = useState(false)
  const [dateError, setDateError] = useState<string | undefined>(undefined)
  const [timeError, setTimeError] = useState<string | undefined>(undefined)
  const [savedAppointment, setSavedAppointment] = useState<AgendaAppointment | null>(null)

  const isOpen = activeDrawer === 'new-appointment'

  useEffect(() => {
    if (!isOpen) return
    setSavedAppointment(null)
    setDateError(undefined)
    setTimeError(undefined)
    setPatient(appointmentDrawerContext?.patientName ?? 'Lina Aït Ali')
    setPhone(appointmentDrawerContext?.phone ?? '0661 38 29 47')
    // Rule §7.3: Never auto-fill or pre-fill dates unless returning from D4b conflict edit or D4c example
    setDate(appointmentDrawerContext?.prefillDate ?? '')
    setTime(appointmentDrawerContext?.prefillTime ?? '')
    setPeriod(appointmentDrawerContext?.prefillShift ?? '')
    setPlan(appointmentDrawerContext?.planLabel ?? 'Soins conservateurs · séance 1/3')
    setIsNewPatient(Boolean(appointmentDrawerContext?.isNewPatient))
  }, [appointmentDrawerContext, isOpen])

  const handlePatientChange = (nextName: string): void => {
    setPatient(nextName)
    const matched = AGENDA_PATIENT_OPTIONS.find(
      (opt) => opt.fullName.toLowerCase() === nextName.trim().toLowerCase()
    )
    if (matched) {
      setPhone(matched.phone)
      setIsNewPatient(matched.isNewPatient)
      if (matched.defaultPlan && !appointmentDrawerContext?.planLabel) {
        setPlan(matched.defaultPlan)
      }
    }
  }

  const handleClose = (): void => {
    setSavedAppointment(null)
    setDate('')
    setTime('')
    setDateError(undefined)
    setTimeError(undefined)
    closeDrawer()
  }

  const handleReturnToAgenda = (): void => {
    handleClose()
    navigate('/agenda')
  }

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault()

    const dateValidation = validateManualBookingDate(date, closures)
    const timeValidation = validateManualTime(time)

    setDateError(dateValidation.error)
    setTimeError(timeValidation.error)

    if (!dateValidation.valid || !dateValidation.iso || !timeValidation.valid) {
      return
    }

    const hourNum = Number(time.split(':')[0])
    const resolvedShift: AppointmentShift =
      period || (hourNum >= 13 ? 'AFTERNOON_3H' : 'MORNING_4H')

    const result = createManualAppointment({
      patientName: patient,
      phone,
      dateInput: date,
      dateIso: dateValidation.iso,
      time,
      shift: resolvedShift,
      planLabel: plan,
      planId: appointmentDrawerContext?.planId,
      sessionId: appointmentDrawerContext?.sessionId,
      waitlistId: appointmentDrawerContext?.waitlistId,
      closureId: appointmentDrawerContext?.closureId,
      closureItemId: appointmentDrawerContext?.closureItemId,
      isNewPatient,
      actorName: persona.fullName
    })

    if (result.status === 'conflict') {
      navigate('/agenda/d4b')
      return
    }

    createBookingMutation.mutate({
      patientName: patient,
      phone,
      treatmentPlanId: appointmentDrawerContext?.planId,
      planLabel: plan,
      dateIso: dateValidation.iso,
      shift: resolvedShift,
      time,
      isNewPatientSlot: isNewPatient,
      progressNote: plan
    })

    setSavedAppointment(result.appointment)
    showToast(`Rendez-vous enregistré pour ${patient}.`)
  }

  const closureDisabledDates = closures.flatMap((c) => {
    const dates: string[] = []
    let cursor = c.startDateIso
    let guard = 0
    while (cursor <= c.endDateIso && guard < 40) {
      dates.push(cursor)
      const [y, m, d] = cursor.split('-').map(Number)
      const next = new Date(Date.UTC(y, m - 1, d + 1))
      cursor = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`
      guard += 1
    }
    return dates
  })

  const canSubmit = date.length === 10 && time.length === 5 && patient.trim().length > 0

  const subtitle = savedAppointment
    ? undefined
    : (appointmentDrawerContext?.subtitleHint ??
      'La date et l’heure sont saisies d’après les indications du dentiste.')

  const savedSessionPart =
    savedAppointment?.planLabel?.split('·')[1]?.trim() || 'Date saisie manuellement'

  return (
    <SlideOverDrawer
      open={isOpen}
      title={savedAppointment ? 'Rendez-vous enregistré' : 'Fixer un rendez-vous'}
      subtitle={subtitle}
      onClose={handleClose}
      footer={
        savedAppointment ? (
          <Button type="button" onClick={handleReturnToAgenda} className="min-w-[200px]">
            Revenir à l’agenda
          </Button>
        ) : (
          <Button
            type="submit"
            form="d4-rdv-form"
            disabled={!canSubmit}
            className="min-w-[228px]"
          >
            Confirmer le rendez-vous
          </Button>
        )
      }
    >
      {savedAppointment ? (
        <div className="flex flex-col gap-2 pt-2">
          <h3 className="text-[22px] font-bold leading-[28px] text-ink">
            {savedAppointment.patientName}
          </h3>
          <p className="text-[16px] font-medium text-ink">
            {formatIsoLongFr(savedAppointment.dateIso)} · {savedAppointment.time}
          </p>
          <p className="text-[14px] text-muted">
            Date saisie manuellement
            {savedAppointment.planLabel
              ? ` · ${savedSessionPart.charAt(0).toUpperCase()}${savedSessionPart.slice(1)}`
              : ''}
          </p>
        </div>
      ) : (
        <form id="d4-rdv-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="d4-patient" className="text-[15px] font-semibold leading-[22px] text-ink">
              Patient
            </label>
            <input
              id="d4-patient"
              type="text"
              list="oralia-agenda-patients"
              required
              value={patient}
              onChange={(e) => handlePatientChange(e.target.value)}
              className="h-[44px] rounded-[8px] border border-border bg-app px-3 text-[15px] font-medium text-ink outline-none focus:border-2 focus:border-deep focus:bg-card"
            />
            <datalist id="oralia-agenda-patients">
              {AGENDA_PATIENT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.fullName} />
              ))}
            </datalist>
            <span className="text-[13px] text-muted tabular-nums">{phone}</span>
          </div>

          <DatePicker
            id="d4-date"
            label="Date · saisie manuelle"
            value={date}
            onChange={(val) => {
              setDate(val)
              if (dateError) setDateError(undefined)
            }}
            error={dateError}
            helperText="Le dentiste fixe la date entre 1 jour et 1 mois."
            allowCalendarPicker
            disabledIsoDates={closureDisabledDates}
          />

          <Select
            id="d4-period"
            label="Période"
            value={period}
            onChange={(e) => setPeriod(e.target.value as AppointmentShift | '')}
            options={[
              { value: '', label: 'Choisir une période' },
              { value: 'MORNING_4H', label: 'Matin · 08:00–12:00' },
              { value: 'AFTERNOON_3H', label: 'Après-midi · 13:00–16:00' }
            ]}
          />

          <TimePicker
            id="d4-time"
            label="Heure · saisie manuelle"
            value={time}
            onChange={(val) => {
              setTime(val)
              if (timeError) setTimeError(undefined)
            }}
            error={timeError}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="d4-plan" className="text-[15px] font-semibold leading-[22px] text-ink">
              Plan associé
            </label>
            <input
              id="d4-plan"
              type="text"
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              className="h-[44px] rounded-[8px] border border-border bg-app px-3 text-[15px] font-medium text-ink outline-none focus:border-2 focus:border-deep focus:bg-card"
            />
          </div>

          <Checkbox
            checked={isNewPatient}
            onChange={setIsNewPatient}
            label="Nouveau patient"
            description="Comptabilisé dans l’objectif journalier de 40 %."
          />
        </form>
      )}
    </SlideOverDrawer>
  )
}
