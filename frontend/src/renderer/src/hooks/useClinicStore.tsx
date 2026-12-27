import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import {
  INITIAL_CHAIRSIDE_SESSION,
  INITIAL_QUEUE,
  INITIAL_TOMORROW_REMINDERS,
  NADIA_CHAIRSIDE_SESSION,
  QUEUE_TIMELINE_TODAY
} from '../data/clinicMockData'
import type {
  ActiveDrawer,
  ActiveModal,
  ChairsideSession,
  QueuePatient,
  QueueTimelineEntry,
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
  queueTimeline: QueueTimelineEntry[]
  queueAuditTrail: { modifiedBy: string; modifiedAt: string }
  karimSuspended: boolean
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
    reason?: string
    noSmartphone: boolean
    isWalkIn: boolean
    actorName?: string
  }) => void
  insertEmergency: (payload: {
    patientName: string
    reason: string
    validatedBy: string
    actorName?: string
  }) => void
  markEmergencyPatientNotified: (patientId: string) => void
  reorderQueue: (fromIndex: number, toIndex: number, actorName?: string) => void
  stepOutPatient: (patientId: string, actorName?: string) => void
  sendPatientToChair: (patientId: string, actorName?: string) => void
  setKarimSuspended: (suspended: boolean) => void
  loadNadiaInChair: () => void
  loadRachidInChair: () => void
  setChairAvailableState: () => void
  markRecalled: (patientId: string, outcome: string, actorName?: string) => void
  saveFastVisit: (payload: Omit<FastVisitRecord, 'savedAt'>) => void
  undoFastVisit: () => void
  finishChairsideAssistant: () => void
  updateReminderStatus: (id: string, status: TomorrowReminder['status']) => void
  resetDemoState: () => void
}

const ClinicStoreContext = createContext<ClinicStoreContextValue | undefined>(undefined)

function formatCurrentTimeLabel(): string {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

function recalculateQueueWaits(items: QueuePatient[]): QueuePatient[] {
  let cumulative = 0
  return items.map((item) => {
    if (item.isEmergency) {
      return { ...item, estimatedMinutes: 0, waitLabel: 'Prioritaire' }
    }
    if (item.waitLabel === 'Prête' || item.waitLabel === 'En route') {
      cumulative += 18
      return { ...item, estimatedMinutes: cumulative }
    }
    cumulative += 18
    return {
      ...item,
      estimatedMinutes: cumulative,
      waitLabel: `≈ ${cumulative} min`
    }
  })
}

export function ClinicStoreProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [queue, setQueue] = useState<QueuePatient[]>(INITIAL_QUEUE)
  const [queueTimeline, setQueueTimeline] = useState<QueueTimelineEntry[]>(QUEUE_TIMELINE_TODAY)
  const [queueAuditTrail, setQueueAuditTrail] = useState<{
    modifiedBy: string
    modifiedAt: string
  }>({
    modifiedBy: 'Yasmine Haddad',
    modifiedAt: '10:41'
  })
  const [karimSuspended, setKarimSuspended] = useState<boolean>(true)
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
      reason,
      noSmartphone,
      isWalkIn,
      actorName
    }: {
      patientName: string
      phone: string
      reason?: string
      noSmartphone: boolean
      isWalkIn: boolean
      actorName?: string
    }) => {
      const trimmed = patientName.trim() || 'Nadia Mansouri'
      const nowLabel = formatCurrentTimeLabel()
      const existing = queue.find((item) => item.fullName.toLowerCase() === trimmed.toLowerCase())

      if (existing) {
        setQueue((prev) =>
          prev.map((item) =>
            item.id === existing.id
              ? {
                  ...item,
                  status: 'WAITING',
                  waitLabel: 'Prête',
                  phone: phone || item.phone,
                  arrivedAt: item.arrivedAt ?? nowLabel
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
          reason: reason?.trim() || (isWalkIn ? 'Patient de passage' : 'Consultation'),
          dossierId: `P-0${130 + queue.length}`,
          phone: phone || '0661 00 00 00',
          isNewPatient: true,
          status: 'WAITING',
          waitLabel: 'Prête',
          estimatedMinutes: 18,
          avatarTone: 'violet',
          arrivedAt: nowLabel
        }
        setQueue((prev) => [newEntry, ...prev])
        setQueueTimeline((prev) => [
          ...prev,
          {
            id: `tl-${Date.now()}`,
            patientName: trimmed,
            arrivedAt: nowLabel,
            inChairAt: '—',
            exitedAt: '—',
            status: 'WAITING'
          }
        ])
      }

      if (chairsideSession?.patientName === 'Rachid Kaci') {
        setLastCompletedPatientName('Rachid Kaci')
        setChairsideSession(null)
        setQueueTimeline((prev) =>
          prev.map((entry) =>
            entry.patientName === 'Rachid Kaci' && entry.exitedAt === '—'
              ? { ...entry, exitedAt: nowLabel, status: 'COMPLETED' }
              : entry
          )
        )
      }

      if (actorName) {
        setQueueAuditTrail({ modifiedBy: actorName, modifiedAt: nowLabel })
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
      validatedBy,
      actorName
    }: {
      patientName: string
      reason: string
      validatedBy: string
      actorName?: string
    }) => {
      const trimmed = patientName.trim() || 'Yacine Boudiaf'
      const nowLabel = formatCurrentTimeLabel()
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
          isEmergency: true,
          status: 'WAITING',
          waitLabel: 'Prioritaire',
          estimatedMinutes: 0,
          avatarTone: 'amber',
          arrivedAt: nowLabel
        }
        return [emergencyPatient, ...shifted]
      })

      setQueueTimeline((prev) => [
        ...prev,
        {
          id: `tl-urg-${Date.now()}`,
          patientName: trimmed,
          arrivedAt: nowLabel,
          inChairAt: '—',
          exitedAt: '—',
          status: 'WAITING'
        }
      ])

      if (actorName) {
        setQueueAuditTrail({ modifiedBy: actorName, modifiedAt: nowLabel })
      }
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

  const reorderQueue = useCallback(
    (fromIndex: number, toIndex: number, actorName?: string) => {
      setQueue((prev) => {
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= prev.length ||
          toIndex >= prev.length ||
          fromIndex === toIndex
        ) {
          return prev
        }
        const next = [...prev]
        const [moved] = next.splice(fromIndex, 1)
        next.splice(toIndex, 0, moved)
        return recalculateQueueWaits(next)
      })
      if (actorName) {
        setQueueAuditTrail({ modifiedBy: actorName, modifiedAt: formatCurrentTimeLabel() })
      }
      showToast('Ordre de passage mis à jour.')
    },
    [showToast]
  )

  const stepOutPatient = useCallback(
    (patientId: string, actorName?: string) => {
      setQueue((prev) =>
        prev.map((item) =>
          item.id === patientId
            ? {
                ...item,
                status: 'LEFT',
                callbackOutcome: undefined
              }
            : item
        )
      )
      if (actorName) {
        setQueueAuditTrail({ modifiedBy: actorName, modifiedAt: formatCurrentTimeLabel() })
      }
      showToast('Patient indiqué comme sorti temporairement.')
    },
    [showToast]
  )

  const sendPatientToChair = useCallback(
    (patientId: string, actorName?: string) => {
      const target = queue.find((item) => item.id === patientId)
      if (!target) return

      if (target.isSuspended) {
        setActiveModal('suspended-treatment')
        return
      }

      const nowLabel = formatCurrentTimeLabel()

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

      setQueueTimeline((prev) => {
        const exists = prev.some((entry) => entry.patientName === target.fullName)
        if (exists) {
          return prev.map((entry) =>
            entry.patientName === target.fullName
              ? { ...entry, inChairAt: nowLabel, status: 'IN_CHAIR' }
              : entry
          )
        }
        return [
          ...prev,
          {
            id: `tl-${Date.now()}`,
            patientName: target.fullName,
            arrivedAt: target.arrivedAt ?? nowLabel,
            inChairAt: nowLabel,
            exitedAt: '—',
            status: 'IN_CHAIR'
          }
        ]
      })

      if (actorName) {
        setQueueAuditTrail({ modifiedBy: actorName, modifiedAt: nowLabel })
      }
      setQueue((prev) => recalculateQueueWaits(prev.filter((item) => item.id !== patientId)))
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
    setQueueTimeline((prev) =>
      prev.map((entry) =>
        entry.patientName === 'Rachid Kaci' && entry.exitedAt === '—'
          ? { ...entry, exitedAt: '10:42', status: 'COMPLETED' }
          : entry
      )
    )
  }, [])

  const markRecalled = useCallback(
    (patientId: string, outcome: string, actorName?: string) => {
      const normalizedOutcome = outcome || 'En route'
      setQueue((prev) =>
        prev.map((item) =>
          item.id === patientId
            ? {
                ...item,
                status:
                  normalizedOutcome === 'Ne répond pas'
                    ? 'LEFT'
                    : normalizedOutcome === 'Revenu en salle'
                      ? 'WAITING'
                      : 'CALLED_BACK',
                waitLabel: normalizedOutcome === 'En route' ? 'En route' : item.waitLabel,
                callbackOutcome: normalizedOutcome
              }
            : item
        )
      )
      if (actorName) {
        setQueueAuditTrail({ modifiedBy: actorName, modifiedAt: formatCurrentTimeLabel() })
      }
      setActiveDrawer(null)
      showToast(`Rappel enregistré (${normalizedOutcome}).`)
    },
    [showToast]
  )

  const saveFastVisit = useCallback(
    (payload: Omit<FastVisitRecord, 'savedAt'>) => {
      const nowLabel = formatCurrentTimeLabel()
      setPreviousChairsideSnapshot((prev) => prev ?? chairsideSession)
      setLastFastVisit({
        ...payload,
        savedAt: nowLabel
      })
      setLastCompletedPatientName(payload.patientName)
      setQueueTimeline((prev) =>
        prev.map((entry) =>
          entry.patientName === payload.patientName && entry.exitedAt === '—'
            ? { ...entry, exitedAt: nowLabel, status: 'COMPLETED' }
            : entry
        )
      )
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
    const nowLabel = formatCurrentTimeLabel()
    setLastCompletedPatientName(name)
    setQueueTimeline((prev) =>
      prev.map((entry) =>
        entry.patientName === name && entry.exitedAt === '—'
          ? { ...entry, exitedAt: nowLabel, status: 'COMPLETED' }
          : entry
      )
    )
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
    setQueueTimeline(QUEUE_TIMELINE_TODAY)
    setQueueAuditTrail({ modifiedBy: 'Yasmine Haddad', modifiedAt: '10:41' })
    setKarimSuspended(true)
    setChairsideSession(INITIAL_CHAIRSIDE_SESSION)
    setLastCompletedPatientName(null)
    setIsOffline(false)
    setStatusBarIssue('none')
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
        queueTimeline,
        queueAuditTrail,
        karimSuspended,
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
        reorderQueue,
        stepOutPatient,
        sendPatientToChair,
        setKarimSuspended,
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
