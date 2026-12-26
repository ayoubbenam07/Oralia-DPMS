import { useState } from 'react'
import { Lock } from 'lucide-react'
import { saveRolePermissionsApi } from '../../api/admin.api'
import { Banner } from '../../components/Banner'
import { Button } from '../../components/Button'
import { Tabs } from '../../components/Tabs'
import { Toggle } from '../../components/Toggle'
import { Tooltip } from '../../components/Tooltip'
import { useClinicStore } from '../../hooks/useClinicStore'
import {
  getPermissionMatrix,
  isAssistantReadOnly,
  isZoneLockedForRole,
  PERMISSION_ZONES,
  resetPermissionMatrix,
  savePermissionMatrix,
  setAssistantReadOnly,
  type PermissionMatrix,
  type PermissionZone
} from '../../lib/permissions'
import type { StaffRole } from '../../types/auth'
import { AdminSubnav } from './AdminSubnav'

const ROLE_COLUMNS: Array<{ role: StaffRole; label: string }> = [
  { role: 'DENTIST', label: 'Dentiste' },
  { role: 'INFORMATICIENNE', label: 'Informaticienne' },
  { role: 'RECEPTIONIST', label: 'Réceptionniste' },
  { role: 'ASSISTANT', label: 'Assistante' }
]

/**
 * M5 · Administration · Droits et permissions (Figma 5:30452).
 */
export function PermissionsAdminPage(): React.JSX.Element {
  const { showToast } = useClinicStore()
  const [matrix, setMatrix] = useState<PermissionMatrix>(getPermissionMatrix)
  const [assistantReadOnly, setAssistantReadOnlyState] = useState<boolean>(isAssistantReadOnly)
  const [tab, setTab] = useState<'cabinet' | 'system'>('cabinet')
  const [saving, setSaving] = useState(false)

  const filteredZones = PERMISSION_ZONES.filter((z) =>
    tab === 'cabinet' ? z.category !== 'Administration' : z.category === 'Administration'
  )

  const handleToggleCell = (role: StaffRole, zone: PermissionZone, next: boolean): void => {
    if (isZoneLockedForRole(role, zone)) return
    setMatrix((prev) => ({
      ...prev,
      [role]: {
        ...prev[role],
        [zone]: next
      }
    }))
  }

  const handleSave = async (): Promise<void> => {
    setSaving(true)
    try {
      const normalized = savePermissionMatrix(matrix)
      setAssistantReadOnly(assistantReadOnly)
      await saveRolePermissionsApi(normalized)
      setMatrix(normalized)
      showToast({
        title: 'Droits et permissions enregistrés',
        detail: 'La navigation et les accès par rôle sont mis à jour.',
        variant: 'success'
      })
    } finally {
      setSaving(false)
    }
  }

  const handleReset = (): void => {
    const defaults = resetPermissionMatrix()
    setAssistantReadOnly(true)
    setAssistantReadOnlyState(true)
    setMatrix(defaults)
    showToast({ title: 'Matrice réinitialisée aux valeurs par défaut', variant: 'info' })
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[13px] font-semibold leading-[18px] text-deep">Administration</p>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Droits et permissions
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Contrôlez l’accès aux zones sensibles pour chacun des quatre rôles.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button type="button" variant="secondary" onClick={handleReset}>
            Réinitialiser
          </Button>
          <Button
            type="button"
            loading={saving}
            loadingLabel="Enregistrement…"
            onClick={handleSave}
          >
            Enregistrer les droits
          </Button>
        </div>
      </header>

      <AdminSubnav />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          activeId={tab}
          onChange={(id) => setTab(id as 'cabinet' | 'system')}
          items={[
            { id: 'cabinet', label: 'Accès du cabinet' },
            { id: 'system', label: 'Données système' }
          ]}
        />

        <div className="rounded-[12px] bg-card px-2 py-0.5 shadow-soft">
          <Toggle
            checked={assistantReadOnly}
            onChange={setAssistantReadOnlyState}
            label="Assistante en lecture seule par défaut"
          />
        </div>
      </div>

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <h2 className="mb-4 text-[20px] font-bold leading-[28px] text-ink">Accès par rôle</h2>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border">
                <th className="py-2.5 pr-4 text-[13px] font-semibold text-muted">Zone</th>
                {ROLE_COLUMNS.map((col) => (
                  <th key={col.role} className="px-3 py-2.5 text-[13px] font-semibold text-muted">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredZones.map((meta) => (
                <tr key={meta.zone} className="hover:bg-app/40">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="text-[15px] font-semibold text-ink">{meta.label}</span>
                      {meta.lockedDentistOnly && (
                        <Tooltip content={meta.lockedReason ?? 'Dentiste uniquement'}>
                          <span className="inline-flex items-center gap-1 rounded-full bg-app px-2 py-0.5 text-[12px] font-semibold text-muted">
                            <Lock className="size-3" aria-hidden="true" />
                            <span>Verrouillé</span>
                          </span>
                        </Tooltip>
                      )}
                    </div>
                    {(meta.lockedReason || meta.note) && (
                      <p className="text-[12px] font-medium text-muted">
                        {meta.lockedReason ?? meta.note}
                      </p>
                    )}
                  </td>

                  {ROLE_COLUMNS.map((col) => {
                    const checked = Boolean(matrix[col.role][meta.zone])
                    const locked = isZoneLockedForRole(col.role, meta.zone)

                    if (locked) {
                      return (
                        <td key={col.role} className="px-3 py-3">
                          <Tooltip
                            content={
                              col.role === 'DENTIST'
                                ? 'Le Dentiste conserve tous les droits.'
                                : (meta.lockedReason ?? 'Totaux et recettes = Dentiste uniquement')
                            }
                          >
                            <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-app px-2.5 py-1 text-[13px] font-semibold text-muted">
                              <Lock className="size-3.5" aria-hidden="true" />
                              <span>{checked ? 'Complet' : 'Réservé'}</span>
                            </span>
                          </Tooltip>
                        </td>
                      )
                    }

                    return (
                      <td key={col.role} className="px-2 py-2">
                        <Toggle
                          checked={checked}
                          onChange={(next) => handleToggleCell(col.role, meta.zone, next)}
                          label={checked ? 'Autorisé' : 'Réservé'}
                        />
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Banner
          variant="info"
          className="mt-5"
          title="Règle de confidentialité (R2)"
          detail="¹ À confirmer. Totaux et recettes : réservés au Dentiste, sans possibilité de délégation."
        />
      </section>
    </div>
  )
}
