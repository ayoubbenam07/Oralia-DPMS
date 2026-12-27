import type { StaffRole } from '../types/auth'

export type PermissionZone =
  | 'overview'
  | 'queue'
  | 'agenda'
  | 'patients_identity'
  | 'patients_clinical'
  | 'anamnese'
  | 'plans_prices'
  | 'payments_one'
  | 'payments_totals'
  | 'relances'
  | 'lab'
  | 'stock'
  | 'sterilisation'
  | 'reports'
  | 'announcements_publish'
  | 'announcements_read'
  | 'backup'
  | 'journal'
  | 'settings'
  | 'users'

export type PermissionMatrix = Record<StaffRole, Record<PermissionZone, boolean>>

export interface PermissionZoneMeta {
  zone: PermissionZone
  label: string
  category: 'Quotidien' | 'Clinique' | 'Cabinet' | 'Finance & analyses' | 'Administration'
  lockedDentistOnly?: boolean
  lockedReason?: string
  note?: string
}

export const PERMISSION_ZONES: PermissionZoneMeta[] = [
  { zone: 'overview', label: 'Vue d’ensemble', category: 'Quotidien' },
  { zone: 'queue', label: 'File d’attente', category: 'Quotidien' },
  { zone: 'agenda', label: 'Agenda & RDV', category: 'Quotidien' },
  { zone: 'patients_identity', label: 'Identité des patients', category: 'Quotidien' },
  {
    zone: 'patients_clinical',
    label: 'Dossier clinique & imagerie',
    category: 'Clinique',
    note: 'Lecture seule par défaut pour l’Assistante'
  },
  { zone: 'anamnese', label: 'Anamnèse & alertes médicales', category: 'Clinique' },
  { zone: 'plans_prices', label: 'Plans de traitement & tarifs', category: 'Clinique' },
  { zone: 'lab', label: 'Laboratoire', category: 'Clinique' },
  { zone: 'sterilisation', label: 'Stérilisation', category: 'Clinique' },
  { zone: 'relances', label: 'Relances & rappels', category: 'Cabinet' },
  { zone: 'stock', label: 'Stock & fournisseurs', category: 'Cabinet' },
  {
    zone: 'announcements_publish',
    label: 'Publier annonces & congés',
    category: 'Cabinet',
    note: 'Autorisation Informaticienne à confirmer avec le cabinet'
  },
  { zone: 'announcements_read', label: 'Lire annonces & congés', category: 'Cabinet' },
  {
    zone: 'payments_one',
    label: 'Encaissement & solde individuel',
    category: 'Finance & analyses'
  },
  {
    zone: 'payments_totals',
    label: 'Totaux, caisse & recettes',
    category: 'Finance & analyses',
    lockedDentistOnly: true,
    lockedReason: 'Totaux et recettes = Dentiste uniquement'
  },
  {
    zone: 'reports',
    label: 'Rapports & analyses',
    category: 'Finance & analyses',
    lockedDentistOnly: true,
    lockedReason: 'Totaux et recettes = Dentiste uniquement'
  },
  {
    zone: 'backup',
    label: 'Sauvegarde & système',
    category: 'Administration',
    lockedDentistOnly: true,
    lockedReason: 'Administration système réservée au Dentiste'
  },
  {
    zone: 'journal',
    label: 'Journal d’activité',
    category: 'Administration',
    lockedDentistOnly: true,
    lockedReason: 'Traçabilité et journal réservés au Dentiste'
  },
  {
    zone: 'settings',
    label: 'Paramètres du cabinet',
    category: 'Administration',
    lockedDentistOnly: true,
    lockedReason: 'Paramètres du cabinet réservés au Dentiste'
  },
  {
    zone: 'users',
    label: 'Utilisateurs & permissions',
    category: 'Administration',
    lockedDentistOnly: true,
    lockedReason: 'Gestion des comptes réservée au Dentiste'
  }
]

export const DEFAULT_PERMISSION_MATRIX: PermissionMatrix = {
  DENTIST: {
    overview: true,
    queue: true,
    agenda: true,
    patients_identity: true,
    patients_clinical: true,
    anamnese: true,
    plans_prices: true,
    payments_one: true,
    payments_totals: true,
    relances: true,
    lab: true,
    stock: true,
    sterilisation: true,
    reports: true,
    announcements_publish: true,
    announcements_read: true,
    backup: true,
    journal: true,
    settings: true,
    users: true
  },
  INFORMATICIENNE: {
    overview: true,
    queue: true,
    agenda: true,
    patients_identity: true,
    patients_clinical: true,
    anamnese: true,
    plans_prices: true,
    payments_one: false,
    payments_totals: false,
    relances: true,
    lab: true,
    stock: true,
    sterilisation: true,
    reports: false,
    announcements_publish: true,
    announcements_read: true,
    backup: false,
    journal: false,
    settings: false,
    users: false
  },
  RECEPTIONIST: {
    overview: true,
    queue: true,
    agenda: true,
    patients_identity: true,
    patients_clinical: false,
    anamnese: false,
    plans_prices: false,
    payments_one: true,
    payments_totals: false,
    relances: true,
    lab: false,
    stock: true,
    sterilisation: false,
    reports: false,
    announcements_publish: false,
    announcements_read: true,
    backup: false,
    journal: false,
    settings: false,
    users: false
  },
  ASSISTANT: {
    overview: true,
    queue: true,
    agenda: true,
    patients_identity: true,
    patients_clinical: true,
    anamnese: true,
    plans_prices: false,
    payments_one: false,
    payments_totals: false,
    relances: false,
    lab: false,
    stock: true,
    sterilisation: true,
    reports: false,
    announcements_publish: false,
    announcements_read: false,
    backup: false,
    journal: false,
    settings: false,
    users: false
  }
}

const MATRIX_STORAGE_KEY = 'oralia_permissions_matrix_v1'
const ASSISTANT_READ_ONLY_KEY = 'oralia_assistant_readonly_v1'

const LOCKED_DENTIST_ONLY_ZONES = new Set<PermissionZone>(
  PERMISSION_ZONES.filter((z) => z.lockedDentistOnly).map((z) => z.zone)
)

function cloneMatrix(source: PermissionMatrix): PermissionMatrix {
  return {
    DENTIST: { ...source.DENTIST },
    INFORMATICIENNE: { ...source.INFORMATICIENNE },
    RECEPTIONIST: { ...source.RECEPTIONIST },
    ASSISTANT: { ...source.ASSISTANT }
  }
}

function enforceLockedRules(matrix: PermissionMatrix): PermissionMatrix {
  const safe = cloneMatrix(matrix)
  for (const meta of PERMISSION_ZONES) {
    safe.DENTIST[meta.zone] = true
    if (LOCKED_DENTIST_ONLY_ZONES.has(meta.zone)) {
      safe.INFORMATICIENNE[meta.zone] = false
      safe.RECEPTIONIST[meta.zone] = false
      safe.ASSISTANT[meta.zone] = false
    }
  }
  return safe
}

export function getPermissionMatrix(): PermissionMatrix {
  try {
    const raw = localStorage.getItem(MATRIX_STORAGE_KEY)
    if (!raw) return cloneMatrix(DEFAULT_PERMISSION_MATRIX)
    const parsed = JSON.parse(raw) as Partial<PermissionMatrix>
    const merged: PermissionMatrix = {
      DENTIST: { ...DEFAULT_PERMISSION_MATRIX.DENTIST, ...parsed.DENTIST },
      INFORMATICIENNE: { ...DEFAULT_PERMISSION_MATRIX.INFORMATICIENNE, ...parsed.INFORMATICIENNE },
      RECEPTIONIST: { ...DEFAULT_PERMISSION_MATRIX.RECEPTIONIST, ...parsed.RECEPTIONIST },
      ASSISTANT: { ...DEFAULT_PERMISSION_MATRIX.ASSISTANT, ...parsed.ASSISTANT }
    }
    return enforceLockedRules(merged)
  } catch {
    return cloneMatrix(DEFAULT_PERMISSION_MATRIX)
  }
}

export function savePermissionMatrix(matrix: PermissionMatrix): PermissionMatrix {
  const safe = enforceLockedRules(matrix)
  try {
    localStorage.setItem(MATRIX_STORAGE_KEY, JSON.stringify(safe))
  } catch {
    // ignore storage quota errors
  }
  return safe
}

export function resetPermissionMatrix(): PermissionMatrix {
  try {
    localStorage.removeItem(MATRIX_STORAGE_KEY)
  } catch {
    // ignore
  }
  return cloneMatrix(DEFAULT_PERMISSION_MATRIX)
}

export function isZoneLockedForRole(role: StaffRole, zone: PermissionZone): boolean {
  if (role === 'DENTIST') return true
  return LOCKED_DENTIST_ONLY_ZONES.has(zone)
}

export function isAssistantReadOnly(): boolean {
  try {
    const raw = localStorage.getItem(ASSISTANT_READ_ONLY_KEY)
    return raw === null ? true : raw === 'true'
  } catch {
    return true
  }
}

export function setAssistantReadOnly(readOnly: boolean): void {
  try {
    localStorage.setItem(ASSISTANT_READ_ONLY_KEY, String(readOnly))
  } catch {
    // ignore
  }
}

/**
 * Central RBAC helper used by AppShell navigation, ProtectedRoute, search, and M5.
 */
export function can(role: StaffRole, zone: PermissionZone): boolean {
  const matrix = getPermissionMatrix()
  return Boolean(matrix[role]?.[zone])
}
