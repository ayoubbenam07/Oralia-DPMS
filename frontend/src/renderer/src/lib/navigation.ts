import {
  BarChart3,
  Bell,
  Box,
  BriefcaseMedical,
  Calendar,
  CalendarClock,
  CheckSquare,
  Eye,
  FileText,
  FlaskConical,
  HardDrive,
  LayoutGrid,
  ListOrdered,
  Phone,
  Pill,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  Wallet
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { can, isAssistantReadOnly } from './permissions'
import type { StaffRole } from '../types/auth'

export type NavGroupId = 'quotidien' | 'clinique' | 'cabinet' | 'finance' | 'systeme'

export type NavBadgeKey = 'queue' | 'relances'

export interface NavItemDef {
  id: string
  label: string
  path: string
  icon: LucideIcon
  badgeKey?: NavBadgeKey
  isVisible: (role: StaffRole) => boolean
}

export interface NavGroupDef {
  id: NavGroupId
  label: string
  icon: LucideIcon
  items: NavItemDef[]
}

export interface ResolvedNavItem extends NavItemDef {
  badgeCount?: number
}

export interface ResolvedNavGroup extends Omit<NavGroupDef, 'items'> {
  items: ResolvedNavItem[]
  totalBadgeCount: number
}

export const OVERVIEW_NAV_ITEM: NavItemDef = {
  id: 'overview',
  label: 'Vue d’ensemble',
  path: '/dashboard',
  icon: LayoutGrid,
  isVisible: (role) => can(role, 'overview')
}

export const NAV_GROUPS: NavGroupDef[] = [
  {
    id: 'quotidien',
    label: 'Quotidien',
    icon: CalendarClock,
    items: [
      {
        id: 'queue',
        label: 'File d’attente',
        path: '/queue',
        icon: ListOrdered,
        badgeKey: 'queue',
        isVisible: (role) => can(role, 'queue')
      },
      {
        id: 'agenda',
        label: 'Agenda & RDV',
        path: '/agenda',
        icon: Calendar,
        isVisible: (role) => can(role, 'agenda')
      },
      {
        id: 'patients',
        label: 'Patients',
        path: '/patients',
        icon: Users,
        isVisible: (role) => can(role, 'patients_identity')
      },
      {
        id: 'followups',
        label: 'Relances',
        path: '/followups',
        icon: Phone,
        badgeKey: 'relances',
        isVisible: (role) => can(role, 'relances')
      }
    ]
  },
  {
    id: 'clinique',
    label: 'Clinique',
    icon: BriefcaseMedical,
    items: [
      {
        id: 'plans',
        label: 'Plans & devis',
        path: '/plans',
        icon: FileText,
        isVisible: (role) => can(role, 'plans_prices')
      },
      {
        id: 'imaging',
        label: 'Imagerie',
        path: '/imaging',
        icon: Eye,
        isVisible: (role) => can(role, 'patients_clinical')
      },
      {
        id: 'prescriptions',
        label: 'Ordonnances',
        path: '/prescriptions',
        icon: Pill,
        isVisible: (role) =>
          can(role, 'patients_clinical') && !(role === 'ASSISTANT' && isAssistantReadOnly())
      },
      {
        id: 'lab',
        label: 'Laboratoire',
        path: '/lab',
        icon: FlaskConical,
        isVisible: (role) => can(role, 'lab')
      },
      {
        id: 'sterilization',
        label: 'Stérilisation',
        path: '/sterilization',
        icon: ShieldCheck,
        isVisible: (role) => can(role, 'sterilisation')
      }
    ]
  },
  {
    id: 'cabinet',
    label: 'Cabinet',
    icon: Box,
    items: [
      {
        id: 'stock',
        label: 'Stock & fournisseurs',
        path: '/stock',
        icon: Box,
        isVisible: (role) => can(role, 'stock')
      },
      {
        id: 'tasks',
        label: 'Tâches & équipe',
        path: '/tasks',
        icon: CheckSquare,
        isVisible: (role) => can(role, 'overview')
      },
      {
        id: 'announcements',
        label: 'Annonces & congés',
        path: '/announcements',
        icon: Bell,
        isVisible: (role) => can(role, 'announcements_read') || can(role, 'announcements_publish')
      }
    ]
  },
  {
    id: 'finance',
    label: 'Finance & analyses',
    icon: Wallet,
    items: [
      {
        id: 'payments',
        label: 'Paiements',
        path: '/payments',
        icon: Wallet,
        isVisible: (role) => can(role, 'payments_one') || can(role, 'payments_totals')
      },
      {
        id: 'cashflow',
        label: 'Caisse & dépenses',
        path: '/cashflow',
        icon: Wallet,
        isVisible: (role) => can(role, 'payments_totals')
      },
      {
        id: 'reports',
        label: 'Rapports & analyses',
        path: '/reports',
        icon: BarChart3,
        isVisible: (role) => can(role, 'reports')
      }
    ]
  },
  {
    id: 'systeme',
    label: 'Système',
    icon: Settings,
    items: [
      {
        id: 'system',
        label: 'Sauvegarde & système',
        path: '/system',
        icon: HardDrive,
        isVisible: (role) => can(role, 'backup')
      },
      {
        id: 'activity',
        label: 'Journal d’activité',
        path: '/activity',
        icon: ScrollText,
        isVisible: (role) => can(role, 'journal')
      },
      {
        id: 'settings',
        label: 'Paramètres',
        path: '/settings',
        icon: Settings,
        isVisible: (role) => can(role, 'settings')
      }
    ]
  }
]

export interface AgendaSubRouteDef {
  id: 'day' | 'week' | 'month' | 'waitlist' | 'plans' | 'closures'
  label: string
  path: string
}

export const AGENDA_SUB_ROUTES: AgendaSubRouteDef[] = [
  { id: 'day', label: 'Jour', path: '/agenda' },
  { id: 'week', label: 'Semaine', path: '/agenda/week' },
  { id: 'month', label: 'Mois', path: '/agenda/month' },
  { id: 'waitlist', label: 'Liste d’attente RDV', path: '/agenda/waitlist' },
  { id: 'plans', label: 'Plans de séances', path: '/agenda/plans' },
  { id: 'closures', label: 'Fermetures & congés', path: '/agenda/closures' }
]

export function isNavRouteActive(pathname: string, itemPath: string): boolean {
  if (itemPath === '/dashboard') {
    return (
      pathname === '/dashboard' ||
      pathname === '/b1' ||
      pathname === '/b2' ||
      pathname === '/b3' ||
      pathname === '/b4'
    )
  }
  if (itemPath === '/queue') {
    return (
      pathname.startsWith('/queue') ||
      pathname === '/b5' ||
      pathname === '/chairside' ||
      pathname === '/fast-visit'
    )
  }
  if (itemPath === '/agenda') {
    return pathname.startsWith('/agenda')
  }
  if (itemPath === '/stock') {
    return pathname.startsWith('/stock')
  }
  if (itemPath === '/followups') {
    return pathname.startsWith('/followups')
  }
  return pathname.startsWith(itemPath)
}

export function resolveNavGroups(
  role: StaffRole,
  badges: Record<NavBadgeKey, number>
): ResolvedNavGroup[] {
  return NAV_GROUPS.map((group) => {
    const visibleItems: ResolvedNavItem[] = group.items
      .filter((item) => item.isVisible(role))
      .map((item) => ({
        ...item,
        badgeCount: item.badgeKey ? badges[item.badgeKey] : undefined
      }))

    const totalBadgeCount = visibleItems.reduce((sum, item) => sum + (item.badgeCount ?? 0), 0)

    return {
      ...group,
      items: visibleItems,
      totalBadgeCount
    }
  }).filter((group) => group.items.length > 0)
}

export function findGroupForPath(pathname: string, groups: ResolvedNavGroup[]): NavGroupId | null {
  for (const group of groups) {
    if (group.items.some((item) => isNavRouteActive(pathname, item.path))) {
      return group.id
    }
  }
  return null
}
