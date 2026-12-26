import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { StatusPill } from '../../components/StatusPill'
import { useAuth } from '../../hooks/useAuth'
import { useClinicStore } from '../../hooks/useClinicStore'
import { can, type PermissionZone } from '../../lib/permissions'

export interface CabinetNotification {
  id: string
  title: string
  detail: string
  timeLabel: string
  tone: 'teal' | 'amber' | 'rose'
  route?: string
  requiredZone?: PermissionZone
  read: boolean
}

export function NotificationDrawer(): React.JSX.Element | null {
  const { persona } = useAuth()
  const {
    notifications,
    isNotificationsOpen,
    closeNotifications,
    markNotificationRead,
    markAllNotificationsRead
  } = useClinicStore()
  const navigate = useNavigate()

  const visibleNotifications = notifications.filter(
    (n) => !n.requiredZone || can(persona.role, n.requiredZone)
  )
  const unreadCount = visibleNotifications.filter((n) => !n.read).length

  return (
    <SlideOverDrawer
      open={isNotificationsOpen}
      title="Notifications du cabinet"
      subtitle={
        unreadCount > 0
          ? `${unreadCount} ${unreadCount > 1 ? 'notifications non lues' : 'notification non lue'}`
          : 'Toutes les notifications sont lues'
      }
      onClose={closeNotifications}
      footer={
        unreadCount > 0 ? (
          <Button type="button" variant="secondary" onClick={markAllNotificationsRead}>
            <CheckCheck className="size-4" />
            Tout marquer comme lu
          </Button>
        ) : undefined
      }
    >
      {visibleNotifications.length === 0 ? (
        <EmptyState
          variant="empty"
          title="Aucune notification"
          description="Les alertes de fauteuil, de stock et de sauvegarde apparaîtront ici."
          icon={<Bell className="size-5" />}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {visibleNotifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                markNotificationRead(item.id)
                if (item.route) {
                  closeNotifications()
                  navigate(item.route)
                }
              }}
              className={[
                'flex w-full cursor-pointer flex-col gap-1.5 rounded-[16px] border p-4 text-left transition',
                item.read
                  ? 'border-border bg-card opacity-80 hover:bg-app'
                  : 'border-deep/25 bg-tint/50 hover:bg-tint'
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-bold leading-[22px] text-ink">{item.title}</span>
                <StatusPill tone={item.tone}>{item.timeLabel}</StatusPill>
              </div>
              <p className="text-[13px] font-medium leading-[18px] text-muted">{item.detail}</p>
            </button>
          ))}
        </div>
      )}
    </SlideOverDrawer>
  )
}
