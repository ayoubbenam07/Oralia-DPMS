import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, ChevronUp, RotateCcw, Wrench } from 'lucide-react'
import { DEV_PERSONAS } from '../data/clinicMockData'
import { useAuth } from '../hooks/useAuth'
import { useClinicStore } from '../hooks/useClinicStore'
import type { StaffRole } from '../types/auth'

const ROLES: StaffRole[] = ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST', 'ASSISTANT']

interface DevQuickJump {
  code: string
  label: string
  action: () => void
  active?: boolean
}

export function DevRoleRouteToolbar(): React.JSX.Element | null {
  if (!import.meta.env.DEV) {
    return null
  }

  return <DevRoleRouteToolbarInner />
}

function DevRoleRouteToolbarInner(): React.JSX.Element {
  const { persona, switchDevRole, lockSession, unlockSession, logout, enterDevBypass } = useAuth()
  const {
    openSearch,
    openNotifications,
    openShortcuts,
    openDrawer,
    openAppointmentDrawer,
    openModal,
    setOffline,
    setStatusBarIssue,
    openSystemIncident,
    loadNadiaInChair,
    loadRachidInChair,
    resetDemoState
  } = useClinicStore()
  const navigate = useNavigate()
  const location = useLocation()

  const [expanded, setExpanded] = useState(false)

  const handleRoleSwitch = (role: StaffRole): void => {
    switchDevRole(role)
    const onOverview =
      location.pathname === '/dashboard' ||
      location.pathname === '/b1' ||
      location.pathname === '/b2' ||
      location.pathname === '/b3' ||
      location.pathname === '/b4' ||
      location.pathname === '/login' ||
      location.pathname === '/lock'

    if (onOverview) {
      navigate(DEV_PERSONAS[role].overviewRoute)
    }
  }

  const quickJumps: DevQuickJump[] = [
    {
      code: 'B1',
      label: 'Dentiste',
      active: location.pathname === '/b1',
      action: () => {
        switchDevRole('DENTIST')
        navigate('/b1')
      }
    },
    {
      code: 'B2',
      label: 'Informat.',
      active: location.pathname === '/b2',
      action: () => {
        switchDevRole('INFORMATICIENNE')
        navigate('/b2')
      }
    },
    {
      code: 'B3',
      label: 'Récept.',
      active: location.pathname === '/b3',
      action: () => {
        switchDevRole('RECEPTIONIST')
        navigate('/b3')
      }
    },
    {
      code: 'B4',
      label: 'Assistante',
      active: location.pathname === '/b4',
      action: () => {
        switchDevRole('ASSISTANT')
        navigate('/b4')
      }
    },
    {
      code: 'B5',
      label: 'Fauteuil',
      active: location.pathname === '/b5',
      action: () => {
        enterDevBypass('DENTIST')
        loadRachidInChair()
        navigate('/b5')
      }
    },
    {
      code: 'B5n',
      label: 'Nadia 1ère',
      action: () => {
        enterDevBypass('DENTIST')
        loadNadiaInChair()
        navigate('/b5')
      }
    },
    {
      code: 'E9',
      label: 'Visite rap.',
      active: location.pathname === '/fast-visit',
      action: () => {
        enterDevBypass('DENTIST')
        navigate('/fast-visit')
      }
    },
    {
      code: 'C1',
      label: 'File',
      active: location.pathname === '/queue',
      action: () => {
        enterDevBypass()
        setOffline(false)
        navigate('/queue')
      }
    },
    {
      code: 'C1b',
      label: 'Fauteuil libre',
      active: location.pathname === '/queue/c1b',
      action: () => {
        enterDevBypass()
        navigate('/queue/c1b')
      }
    },
    {
      code: 'C1vide',
      label: 'File vide',
      active: location.pathname === '/queue/empty',
      action: () => {
        enterDevBypass()
        navigate('/queue/empty')
      }
    },
    {
      code: 'C1load',
      label: 'Chargement',
      active: location.pathname === '/queue/loading',
      action: () => {
        enterDevBypass()
        navigate('/queue/loading')
      }
    },
    {
      code: 'C1err',
      label: 'Erreur file',
      active: location.pathname === '/queue/error',
      action: () => {
        enterDevBypass()
        navigate('/queue/error')
      }
    },
    {
      code: 'C2',
      label: 'Arrivée',
      action: () => {
        enterDevBypass()
        openDrawer('arrival')
      }
    },
    {
      code: 'C3',
      label: 'Urgence',
      action: () => {
        enterDevBypass()
        openDrawer('emergency')
      }
    },
    {
      code: 'C3b',
      label: 'Urg. OK',
      active: location.pathname === '/queue/c3b',
      action: () => {
        enterDevBypass()
        navigate('/queue/c3b')
      }
    },
    {
      code: 'C4',
      label: 'Suspendu',
      action: () => {
        enterDevBypass()
        openModal('suspended-treatment')
      }
    },
    {
      code: 'C4a',
      label: 'Karim B.',
      active: location.pathname === '/queue/c4a',
      action: () => {
        enterDevBypass()
        navigate('/queue/c4a')
      }
    },
    {
      code: 'C5',
      label: 'Hors ligne',
      active: location.pathname === '/queue/c5' || location.pathname === '/queue/offline',
      action: () => {
        enterDevBypass()
        navigate('/queue/c5')
      }
    },
    {
      code: 'C5rap',
      label: 'Rappeler',
      action: () => {
        enterDevBypass()
        openDrawer('recall', 'q-amine')
      }
    },
    {
      code: 'C6',
      label: 'Écran TV',
      active: location.pathname === '/queue/c6',
      action: () => {
        enterDevBypass()
        navigate('/queue/c6')
      }
    },
    {
      code: 'C7',
      label: 'Analyse',
      active: location.pathname === '/queue/c7',
      action: () => {
        enterDevBypass()
        navigate('/queue/c7')
      }
    },
    {
      code: 'I5',
      label: 'Stock',
      active: location.pathname === '/stock/alerts',
      action: () => {
        enterDevBypass()
        navigate('/stock/alerts')
      }
    },
    {
      code: 'F2',
      label: 'Rappels',
      active: location.pathname === '/followups/tomorrow',
      action: () => {
        enterDevBypass()
        navigate('/followups/tomorrow')
      }
    },
    {
      code: 'E2',
      label: 'Nouv. pat.',
      action: () => {
        enterDevBypass()
        openDrawer('new-patient')
      }
    },
    {
      code: 'D1',
      label: 'Agenda jour',
      active: location.pathname === '/agenda',
      action: () => {
        enterDevBypass()
        navigate('/agenda')
      }
    },
    {
      code: 'D2',
      label: 'Semaine',
      active: location.pathname === '/agenda/week',
      action: () => {
        enterDevBypass()
        navigate('/agenda/week')
      }
    },
    {
      code: 'D3',
      label: 'Mois',
      active: location.pathname === '/agenda/month',
      action: () => {
        enterDevBypass()
        navigate('/agenda/month')
      }
    },
    {
      code: 'D4',
      label: 'Fixer RDV',
      action: () => {
        enterDevBypass()
        openAppointmentDrawer()
      }
    },
    {
      code: 'D4b',
      label: 'Créneau pris',
      active: location.pathname === '/agenda/d4b',
      action: () => {
        enterDevBypass()
        navigate('/agenda/d4b')
      }
    },
    {
      code: 'D4c',
      label: 'Saisie ex.',
      action: () => {
        enterDevBypass()
        openAppointmentDrawer({
          patientName: 'Lina Aït Ali',
          phone: '0661 38 29 47',
          planLabel: 'Soins conservateurs · séance 1/3',
          prefillDate: '26/11/2026',
          prefillTime: '14:45',
          subtitleHint: 'Exemple de saisie manuelle, sur indication du dentiste.'
        })
      }
    },
    {
      code: 'D5',
      label: 'Fiche RDV',
      active:
        location.pathname.startsWith('/agenda/appointment/') &&
        !location.pathname.endsWith('/cancel'),
      action: () => {
        enterDevBypass()
        navigate('/agenda/appointment/apt-jeu26-hocine')
      }
    },
    {
      code: 'D6',
      label: 'Annuler RDV',
      active: location.pathname.endsWith('/cancel'),
      action: () => {
        enterDevBypass()
        navigate('/agenda/appointment/apt-jeu26-hocine/cancel')
      }
    },
    {
      code: 'D7',
      label: 'Liste att. RDV',
      active: location.pathname === '/agenda/waitlist',
      action: () => {
        enterDevBypass()
        navigate('/agenda/waitlist')
      }
    },
    {
      code: 'D8',
      label: 'Plan séances',
      active: location.pathname.startsWith('/agenda/plans'),
      action: () => {
        enterDevBypass()
        navigate('/agenda/plans')
      }
    },
    {
      code: 'D9',
      label: 'Fermeture',
      active: location.pathname === '/agenda/closures',
      action: () => {
        enterDevBypass()
        navigate('/agenda/closures')
      }
    },
    {
      code: 'N1',
      label: 'Ctrl+K',
      action: () => {
        enterDevBypass()
        openSearch()
      }
    },
    {
      code: 'N2e',
      label: 'Échec enr.',
      action: () => {
        enterDevBypass()
        setStatusBarIssue('save-error')
        openSystemIncident('save-error')
      }
    },
    {
      code: 'N2s',
      label: 'Sauv. ret.',
      action: () => {
        enterDevBypass()
        setStatusBarIssue('backup-late')
        openSystemIncident('backup-late')
      }
    },
    {
      code: 'Notif',
      label: 'Cloche',
      action: () => {
        enterDevBypass()
        openNotifications()
      }
    },
    {
      code: '?',
      label: 'Raccourcis',
      action: () => {
        enterDevBypass()
        openShortcuts()
      }
    },
    {
      code: 'M4',
      label: 'Utilisat.',
      active: location.pathname === '/settings/users',
      action: () => {
        enterDevBypass('DENTIST')
        navigate('/settings/users')
      }
    },
    {
      code: 'M5',
      label: 'Droits',
      active: location.pathname === '/settings/permissions',
      action: () => {
        enterDevBypass('DENTIST')
        navigate('/settings/permissions')
      }
    },
    {
      code: 'M11',
      label: 'Apparence',
      active: location.pathname === '/settings/appearance',
      action: () => {
        enterDevBypass('DENTIST')
        navigate('/settings/appearance')
      }
    },
    {
      code: 'M12',
      label: 'Sécurité',
      active: location.pathname === '/settings/security',
      action: () => {
        enterDevBypass('DENTIST')
        navigate('/settings/security')
      }
    },
    {
      code: 'M13',
      label: 'Aide',
      active: location.pathname === '/help',
      action: () => {
        enterDevBypass()
        navigate('/help')
      }
    },
    {
      code: 'A4',
      label: 'Verrou',
      active: location.pathname === '/lock',
      action: () => {
        enterDevBypass()
        lockSession()
        navigate('/lock')
      }
    },
    {
      code: 'A1',
      label: 'Login',
      active: location.pathname === '/login',
      action: () => {
        unlockSession()
        logout()
        navigate('/login')
      }
    },
    {
      code: 'A2',
      label: 'Mdp oublié',
      active: location.pathname === '/forgot-password',
      action: () => navigate('/forgot-password')
    },
    {
      code: 'A3',
      label: '1ère conn.',
      active: location.pathname === '/first-login',
      action: () => navigate('/first-login')
    },
    {
      code: 'A5',
      label: 'Expirée',
      active: location.pathname === '/session-expired',
      action: () => navigate('/session-expired')
    },
    {
      code: 'A6',
      label: 'Reprise OK',
      active: location.pathname === '/recovery',
      action: () => {
        enterDevBypass()
        navigate('/recovery', { state: { mode: 'verified' } })
      }
    },
    {
      code: 'A6b',
      label: 'Saisie inc.',
      action: () => {
        enterDevBypass()
        navigate('/recovery', { state: { mode: 'incomplete' } })
      }
    },
    {
      code: 'A7',
      label: 'Visite',
      active: location.pathname === '/welcome',
      action: () => {
        enterDevBypass()
        navigate('/welcome')
      }
    },
    {
      code: 'A8',
      label: 'MàJ',
      active: location.pathname === '/maintenance',
      action: () => {
        enterDevBypass()
        navigate('/maintenance')
      }
    }
  ]

  return (
    <div className="fixed right-4 bottom-10 z-50 flex flex-col items-end">
      {expanded && (
        <div className="mb-2 w-[360px] rounded-[16px] border border-border bg-card/95 p-3.5 shadow-card backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
            <span className="text-[12px] font-bold tracking-wide text-deep uppercase">
              Dev Switcher · Oralia
            </span>
            <button
              type="button"
              onClick={() => {
                resetDemoState()
                enterDevBypass('DENTIST')
                navigate('/b1')
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-2 py-1 text-[11px] font-semibold text-muted hover:bg-app hover:text-ink"
            >
              <RotateCcw className="size-3" />
              Reset démo
            </button>
          </div>

          <div className="mt-2.5">
            <div className="mb-1.5 text-[11px] font-semibold text-muted uppercase">
              Rôle actif (sans mot de passe)
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {ROLES.map((role) => {
                const p = DEV_PERSONAS[role]
                const isSelected = persona.role === role
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleRoleSwitch(role)}
                    className={[
                      'cursor-pointer rounded-[8px] px-2.5 py-1.5 text-left text-[12px] font-semibold transition',
                      isSelected
                        ? 'bg-button text-card'
                        : 'bg-app text-ink hover:bg-tint hover:text-deep'
                    ].join(' ')}
                  >
                    {p.roleLabel}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-3">
            <div className="mb-1.5 text-[11px] font-semibold text-muted uppercase">
              Écrans B1–B5 & sous-pages
            </div>
            <div className="grid max-h-[210px] grid-cols-3 gap-1.5 overflow-y-auto pr-0.5">
              {quickJumps.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={item.action}
                  className={[
                    'flex cursor-pointer flex-col items-start rounded-[8px] border px-2 py-1 text-left transition',
                    item.active
                      ? 'border-deep bg-tint text-deep'
                      : 'border-border bg-card text-ink hover:bg-app'
                  ].join(' ')}
                >
                  <span className="text-[11px] font-bold">{item.code}</span>
                  <span className="truncate text-[10px] text-muted">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-deep/30 bg-card/95 px-3.5 py-1.5 text-[12px] font-bold text-deep shadow-card backdrop-blur-sm transition hover:bg-tint"
      >
        <Wrench className="size-3.5" />
        <span>DEV · {persona.roleLabel}</span>
        {expanded ? <ChevronDown className="size-3.5" /> : <ChevronUp className="size-3.5" />}
      </button>
    </div>
  )
}
