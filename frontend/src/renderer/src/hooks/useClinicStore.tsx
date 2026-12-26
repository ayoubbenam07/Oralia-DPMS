import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import {
  INITIAL_CHAIRSIDE_SESSION,
  INITIAL_QUEUE,
  INITIAL_TOMORROW_REMINDERS,
  NADIA_CHAIRSIDE_SESSION
} from '../data/clinicMockData'
import type {
  ActiveDrawer,
  ActiveModal,
  ChairsideSession,
  QueuePatient,
  TomorrowReminder
} from '../types/clinic'
import type { CabinetNotification } from '../features/operations/NotificationDrawer'
import type { SystemIncidentKind } from '../features/operations/SystemIncidentModal'

export interface EmergencyConfirmState {
  patientName: string
  reason: string
  validatedBy: string
  notifiedIds: string[]
}

export interface FastVisitRecord {
  patientName: string
  treatmentLabel: string
  clinicalNote: string
  cashAmountDa: number
  nextDate: string
  savedAt: string
}

export interface ToastPayload {
  title: string
  detail?: string
  variant?: 'success' | 'error' | 'info'
  actionLabel?: string
  onAction?: () => void
}

export type StatusBarIssue = 'none' | 'save-error' | 'backup-late'

const INITIAL_NOTIFICATIONS: CabinetNotification[] = [
  {
    id: 'notif-1',
    title: 'Rachid Kaci au fauteuil',
    detail: 'Anamnèse · Hypertension signalée sur le dossier.',
    timeLabel: 'En cours',
    tone: 'rose',
    route: '/b5',
    requiredZone: 'queue',
    read: false
  },
  {
    id: 'notif-2',
    title: 'Stock bas · Articaïne',
    detail: '42 cartouches restantes (seuil critique : 50).',
    timeLabel: 'Stock',
    tone: 'amber',
    route: '/stock/alerts',
    requiredZone: 'stock',
    read: false
  },
  {
    id: 'notif-3',
    title: '2 rappels de demain à confirmer',
    detail: 'Patients programmés pour jeudi 26 novembre.',
    timeLabel: 'Relances',
    tone: 'teal',
    route: '/followups/tomorrow',
    requiredZone: 'relances',
    read: false
  }
]

interface ClinicStoreContextValue {
  queue: QueuePatient[]
  chairsideSession: ChairsideSession | null
  lastCompletedPatientName: string | null
  isOffline: boolean
  statusBarIssue: StatusBarIssue
  systemIncident: SystemIncidentKind
  isSearchOpen: boolean
  isNotificationsOpen: boolean
  isShortcutsOpen: boolean
  notifications: CabinetNotification[]
  activeDrawer: ActiveDrawer
  activeModal: ActiveModal
  recallTargetId: string | null
  tomorrowReminders: TomorrowReminder[]
  emergencyConfirm: EmergencyConfirmState | null
  lastFastVisit: FastVisitRecord | null
  toastMessage: string | null
  toastPayload: ToastPayload | null
  setOffline: (offline: boolean) => void
  setStatusBarIssue: (issue: StatusBarIssue) => void
  openSystemIncident: (incident: SystemIncidentKind) => void
  closeSystemIncident: () => void
  openSearch: () => void
  closeSearch: () => void
  openNotifications: () => void
  closeNotifications: () => void
  openShortcuts: () => void
  closeShortcuts: () => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  openDrawer: (drawer: ActiveDrawer, targetId?: string) => void
  closeDrawer: () => void
  openModal: (modal: ActiveModal) => void
  closeModal: () => void
  showToast: (message: string | ToastPayload) => void
  clearToast: () => void
  confirmArrival: (payload: {
    patientName: string
    phone: string
    noSmartphone: boolean
    isWalkIn: boolean
  }) => void
  insertEmergency: (payload: { patientName: string; reason: string; validatedBy: string }) => void
  markEmergencyPatientNotified: (patientId: string) => void
  sendPatientToChair: (patientId: string) => void
  loadNadiaInChair: () => void
  loadRachidInChair: () => void
  setChairAvailableState: () => void
  markRecalled: (patientId: string, outcome: string) => void
  saveFastVisit: (payload: Omit<FastVisitRecord, 'savedAt'>) => void
  undoFastVisit: () => void
  finishChairsideAssistant: () => void
  updateReminderStatus: (id: string, status: TomorrowReminder['status']) => void
  resetDemoState: () => void
}

const ClinicStoreContext = createContext<ClinicStoreContextValue | undefined>(undefined)

export function ClinicStoreProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [queue, setQueue] = useState<QueuePatient[]>(INITIAL_QUEUE)
  const [chairsideSession, setChairsideSession] = useState<ChairsideSession | null>(
    INITIAL_CHAIRSIDE_SESSION
  )
  const [lastCompletedPatientName, setLastCompletedPatientName] = useState<string | null>(null)
  const [isOffline, setIsOffline] = useState(false)
  const [statusBarIssue, setStatusBarIssue] = useState<StatusBarIssue>('none')
  const [systemIncident, setSystemIncident] = useState<SystemIncidentKind>(null)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false)
  const [notifications, setNotifications] = useState<CabinetNotification[]>(INITIAL_NOTIFICATIONS)
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null)
  const [activeModal, setActiveModal] = useState<ActiveModal>(null)
  const [recallTargetId, setRecallTargetId] = useState<string | null>('q-amine')
  const [tomorrowReminders, setTomorrowReminders] = useState<TomorrowReminder[]>(
    INITIAL_TOMORROW_REMINDERS
  )
  const [emergencyConfirm, setEmergencyConfirm] = useState<EmergencyConfirmState | null>({
    patientName: 'Yacine Boudiaf',
    reason: 'Douleur aiguë',
    validatedBy: 'Urgence validée par Dr. Benali',
    notifiedIds: []
  })
  const [lastFastVisit, setLastFastVisit] = useState<FastVisitRecord | null>(null)
  const [previousChairsideSnapshot, setPreviousChairsideSnapshot] =
    useState<ChairsideSession | null>(null)
  const [toastPayload, setToastPayload] = useState<ToastPayload | null>(null)

  const showToast = useCallback((message: string | ToastPayload) => {
    setToastPayload(typeof message === 'string' ? { title: message, variant: 'success' } : message)
  }, [])

  const clearToast = useCallback(() => {
    setToastPayload(null)
  }, [])

  const openSearch = useCallback(() => setIsSearchOpen(true), [])
  const closeSearch = useCallback(() => setIsSearchOpen(false), [])
  const openNotifications = useCallback(() => setIsNotificationsOpen(true), [])
  const closeNotifications = useCallback(() => setIsNotificationsOpen(false), [])
  const openShortcuts = useCallback(() => setIsShortcutsOpen(true), [])
  const closeShortcuts = useCallback(() => setIsShortcutsOpen(false), [])
  const openSystemIncident = useCallback((incident: SystemIncidentKind) => {
    setSystemIncident(incident)
  }, [])
  const closeSystemIncident = useCallback(() => setSystemIncident(null), [])

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }, [])

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }, [])

  const openDrawer = useCallback((drawer: ActiveDrawer, targetId?: string) => {
    if (targetId) {
      setRecallTargetId(targetId)
    }
    setActiveDrawer(drawer)
  }, [])

  const closeDrawer = useCallback(() => setActiveDrawer(null), [])
  const openModal = useCallback((modal: ActiveModal) => setActiveModal(modal), [])
  const closeModal = useCallback(() => setActiveModal(null), [])

  const confirmArrival = useCallback(
    ({
      patientName,
      phone,
      noSmartphone,
      isWalkIn
    }: {
      patientName: string
      phone: string
      noSmartphone: boolean
      isWalkIn: boolean
    }) => {
      const trimmed = patientName.trim() || 'Nadia Mansouri'
      const existing = queue.find((item) => item.fullName.toLowerCase() === trimmed.toLowerCase())

      if (existing) {
        setQueue((prev) =>
          prev.map((item) =>
            item.id === existing.id
              ? {
                  ...item,
                  status: 'WAITING',
                  waitLabel: 'Prête',
                  phone: phone || item.phone
                }
              : item
          )
        )
      } else {
        const parts = trimmed.split(' ').filter(Boolean)
        const initials =
          parts.length >= 2
            ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
            : trimmed.slice(0, 2).toUpperCase()
        const newEntry: QueuePatient = {
          id: `q-${Date.now()}`,
          ticketNumber: `A-0${20 + queue.length}`,
          fullName: trimmed,
          initials,
          reason: isWalkIn ? 'Patient de passage' : 'Consultation',
          dossierId: `P-0${130 + queue.length}`,
          phone: phone || '0661 00 00 00',
          isNewPatient: true,
          status: 'WAITING',
          waitLabel: 'Prête',
          estimatedMinutes: 18,
          avatarTone: 'violet',
          arrivedAt: '10:42'
        }
        setQueue((prev) => [newEntry, ...prev])
      }

      if (chairsideSession?.patientName === 'Rachid Kaci') {
        setLastCompletedPatientName('Rachid Kaci')
        setChairsideSession(null)
      }

      setActiveDrawer(null)
      showToast(
        noSmartphone
          ? `Arrivée enregistrée pour ${trimmed} (appeler au guichet).`
          : `Arrivée de ${trimmed} enregistrée.`
      )
    },
    [chairsideSession?.patientName, queue, showToast]
  )

  const insertEmergency = useCallback(
    ({
      patientName,
      reason,
      validatedBy
    }: {
      patientName: string
      reason: string
      validatedBy: string
    }) => {
      const trimmed = patientName.trim() || 'Yacine Boudiaf'
      const parts = trimmed.split(' ').filter(Boolean)
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
          : trimmed.slice(0, 2).toUpperCase()

      setQueue((prev) => {
        const shifted = prev.map((item) => {
          const nextMinutes = item.estimatedMinutes + 18
          return {
            ...item,
            estimatedMinutes: nextMinutes,
            waitLabel: `≈ ${nextMinutes} min`
          }
        })
        const emergencyPatient: QueuePatient = {
          id: `q-urg-${Date.now()}`,
          ticketNumber: 'U-001',
          fullName: trimmed,
          initials,
          reason: `Urgence · ${reason || 'Douleur aiguë'}`,
          dossierId: 'P-0115',
          phone: '0551 77 45 10',
          isNewPatient: false,
          status: 'WAITING',
          waitLabel: 'Prioritaire',
          estimatedMinutes: 0,
          avatarTone: 'amber',
          arrivedAt: '10:42'
        }
        return [emergencyPatient, ...shifted]
      })

      setEmergencyConfirm({
        patientName: trimmed,
        reason,
        validatedBy,
        notifiedIds: []
      })
      setActiveDrawer(null)
    },
    []
  )

  const markEmergencyPatientNotified = useCallback((patientId: string) => {
    setEmergencyConfirm((prev) =>
      prev
        ? {
            ...prev,
            notifiedIds: prev.notifiedIds.includes(patientId)
              ? prev.notifiedIds
              : [...prev.notifiedIds, patientId]
          }
        : null
    )
  }, [])

  const sendPatientToChair = useCallback(
    (patientId: string) => {
      const target = queue.find((item) => item.id === patientId)
      if (!target) return

      if (target.isSuspended) {
        setActiveModal('suspended-treatment')
        return
      }

      setChairsideSession({
        patientId: target.id,
        patientName: target.fullName,
        subtitle: target.isNewPatient
          ? 'Nouveau dossier · 25/11/2026'
          : `${target.age ?? 38} ans · Dossier patient`,
        medicalAlert: target.medicalAlert ?? null,
        treatmentTitle: target.isNewPatient
          ? 'Consultation initiale'
          : `${target.reason}${target.tooth ? ` · dent ${target.tooth}` : ''}`,
        sessionProgressLabel: target.isNewPatient
          ? 'Première consultation · Aucun plan actif'
          : target.sessionLabel || 'Séance en cours',
        elapsedMinutes: 0,
        plannedMinutes: 18,
        isFirstConsultation: target.isNewPatient,
        tooth: target.tooth,
        remainingBalanceDa: target.isNewPatient ? 2500 : 6000
      })

      setQueue((prev) => prev.filter((item) => item.id !== patientId))
      setLastCompletedPatientName(null)
    },
    [queue]
  )

  const loadNadiaInChair = useCallback(() => {
    setChairsideSession(NADIA_CHAIRSIDE_SESSION)
    setLastCompletedPatientName(null)
  }, [])

  const loadRachidInChair = useCallback(() => {
    setChairsideSession(INITIAL_CHAIRSIDE_SESSION)
    setLastCompletedPatientName(null)
  }, [])

  const setChairAvailableState = useCallback(() => {
    setChairsideSession(null)
    setLastCompletedPatientName('Rachid Kaci')
    setQueue((prev) =>
      prev.map((item) => (item.id === 'q-nadia' ? { ...item, waitLabel: 'Prête' } : item))
    )
  }, [])

  const markRecalled = useCallback(
    (patientId: string, outcome: string) => {
      setQueue((prev) =>
        prev.map((item) =>
          item.id === patientId
            ? {
                ...item,
                status: outcome === 'Ne répond pas' ? 'LEFT' : 'WAITING',
                waitLabel: outcome === 'En route' ? 'En route' : item.waitLabel
              }
            : item
        )
      )
      setActiveDrawer(null)
      showToast(`Rappel enregistré (${outcome || 'Appelé'}).`)
    },
    [showToast]
  )

  const saveFastVisit = useCallback(
    (payload: Omit<FastVisitRecord, 'savedAt'>) => {
      setPreviousChairsideSnapshot((prev) => prev ?? chairsideSession)
      setLastFastVisit({
        ...payload,
        savedAt: '10:42'
      })
      setLastCompletedPatientName(payload.patientName)
      setChairsideSession(null)
    },
    [chairsideSession]
  )

  const undoFastVisit = useCallback(() => {
    if (previousChairsideSnapshot) {
      setChairsideSession(previousChairsideSnapshot)
      setPreviousChairsideSnapshot(null)
    }
    setLastFastVisit(null)
    setLastCompletedPatientName(null)
    showToast('Enregistrement annulé.')
  }, [previousChairsideSnapshot, showToast])

  const finishChairsideAssistant = useCallback(() => {
    const name = chairsideSession?.patientName ?? 'Rachid Kaci'
    setLastCompletedPatientName(name)
    setChairsideSession(null)
    showToast(`Séance de ${name} marquée terminée au fauteuil.`)
  }, [chairsideSession?.patientName, showToast])

  const updateReminderStatus = useCallback(
    (id: string, status: TomorrowReminder['status']) => {
      setTomorrowReminders((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      )
      showToast('Statut du rappel mis à jour.')
    },
    [showToast]
  )

  const resetDemoState = useCallback(() => {
    setQueue(INITIAL_QUEUE)
    setChairsideSession(INITIAL_CHAIRSIDE_SESSION)
    setLastCompletedPatientName(null)
    setIsOffline(false)
    setIsSearchOpen(false)
    setActiveDrawer(null)
    setActiveModal(null)
    setTomorrowReminders(INITIAL_TOMORROW_REMINDERS)
    setLastFastVisit(null)
    setPreviousChairsideSnapshot(null)
  }, [])

  return (
    <ClinicStoreContext.Provider
      value={{
        queue,
        chairsideSession,
        lastCompletedPatientName,
        isOffline,
        statusBarIssue,
        systemIncident,
        isSearchOpen,
        isNotificationsOpen,
        isShortcutsOpen,
        notifications,
        activeDrawer,
        activeModal,
        recallTargetId,
        tomorrowReminders,
        emergencyConfirm,
        lastFastVisit,
        toastMessage: toastPayload?.title ?? null,
        toastPayload,
        setOffline: setIsOffline,
        setStatusBarIssue,
        openSystemIncident,
        closeSystemIncident,
        openSearch,
        closeSearch,
        openNotifications,
        closeNotifications,
        openShortcuts,
        closeShortcuts,
        markNotificationRead,
        markAllNotificationsRead,
        openDrawer,
        closeDrawer,
        openModal,
        closeModal,
        showToast,
        clearToast,
        confirmArrival,
        insertEmergency,
        markEmergencyPatientNotified,
        sendPatientToChair,
        loadNadiaInChair,
        loadRachidInChair,
        setChairAvailableState,
        markRecalled,
        saveFastVisit,
        undoFastVisit,
        finishChairsideAssistant,
        updateReminderStatus,
        resetDemoState
      }}
    >
      {children}
    </ClinicStoreContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useClinicStore(): ClinicStoreContextValue {
  const ctx = useContext(ClinicStoreContext)
  if (!ctx) {
    throw new Error('useClinicStore must be used within ClinicStoreProvider')
  }
  return ctx
}
