import { useEffect, useState, type FormEvent } from 'react'
import { ChevronRight, KeyRound, LockOpen, Plus, ShieldOff, UserCheck } from 'lucide-react'
import {
  createStaffAccount,
  getStaffAccounts,
  resetStaffPassword,
  toggleStaffAccountStatus,
  type StaffAccountRecord
} from '../../api/admin.api'
import { AvatarBadge } from '../../components/AvatarBadge'
import { Banner } from '../../components/Banner'
import { Button } from '../../components/Button'
import { Input } from '../../components/Input'
import { ModalDialog } from '../../components/ModalDialog'
import { Select } from '../../components/Select'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { StatusPill } from '../../components/StatusPill'
import { useClinicStore } from '../../hooks/useClinicStore'
import { setFirstLoginPasswordRequired } from '../../lib/accessSettings'
import type { StaffRole } from '../../types/auth'
import { AdminSubnav } from './AdminSubnav'

/**
 * M4 · Administration · Utilisateurs (Figma 5:30204).
 */
export function UsersAdminPage(): React.JSX.Element {
  const { showToast } = useClinicStore()
  const [accounts, setAccounts] = useState<StaffAccountRecord[]>([])
  const [loading, setLoading] = useState(true)

  // New user drawer state
  const [isNewOpen, setIsNewOpen] = useState(false)
  const [newFullName, setNewFullName] = useState('')
  const [newUsername, setNewUsername] = useState('')
  const [newRole, setNewRole] = useState<StaffRole>('ASSISTANT')
  const [newStation, setNewStation] = useState('PC 1')
  const [newTempPassword, setNewTempPassword] = useState('Oralia2026!')
  const [creating, setCreating] = useState(false)

  // Manage account drawer & confirmation modal
  const [selectedAccount, setSelectedAccount] = useState<StaffAccountRecord | null>(null)
  const [tempPasswordIssued, setTempPasswordIssued] = useState<string | null>(null)
  const [confirmDisableTarget, setConfirmDisableTarget] = useState<StaffAccountRecord | null>(null)

  useEffect(() => {
    let active = true
    getStaffAccounts()
      .then((list) => {
        if (active) setAccounts(list)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const activeCount = accounts.filter((a) => a.status === 'ACTIVE').length

  const handleCreateUser = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if (!newFullName.trim() || !newUsername.trim()) return
    setCreating(true)
    try {
      const created = await createStaffAccount({
        fullName: newFullName,
        username: newUsername,
        role: newRole,
        pcStation: newStation,
        temporaryPassword: newTempPassword
      })
      setFirstLoginPasswordRequired(created.username, true)
      setAccounts((prev) => [...prev, created])
      setIsNewOpen(false)
      setNewFullName('')
      setNewUsername('')
      showToast({
        title: `Compte ${created.fullName} créé`,
        detail: 'Changement de mot de passe requis à la première connexion.',
        variant: 'success'
      })
    } finally {
      setCreating(false)
    }
  }

  const handleResetPassword = async (account: StaffAccountRecord): Promise<void> => {
    const res = await resetStaffPassword(account.id)
    setFirstLoginPasswordRequired(account.username, true)
    try {
      localStorage.removeItem(`oralia_login_attempts_${account.username.toLowerCase()}`)
    } catch {
      // ignore
    }
    setTempPasswordIssued(res.temporaryPassword)
    const refreshed = await getStaffAccounts()
    setAccounts(refreshed)
    showToast({
      title: `Mot de passe réinitialisé pour ${account.fullName}`,
      variant: 'success'
    })
  }

  const handleToggleStatus = async (account: StaffAccountRecord): Promise<void> => {
    const nextStatus = account.status === 'DISABLED' ? 'ACTIVE' : 'DISABLED'
    const updated = await toggleStaffAccountStatus(account.id, nextStatus)
    setAccounts(updated)
    setConfirmDisableTarget(null)
    setSelectedAccount((prev) =>
      prev && prev.id === account.id ? { ...prev, status: nextStatus } : prev
    )
    showToast({
      title:
        nextStatus === 'DISABLED'
          ? `Compte ${account.fullName} désactivé`
          : `Compte ${account.fullName} réactivé`,
      variant: nextStatus === 'DISABLED' ? 'info' : 'success'
    })
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[13px] font-semibold leading-[18px] text-deep">Administration</p>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Utilisateurs
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Gérez les comptes qui ont accès au cabinet.
          </p>
        </div>

        <Button type="button" onClick={() => setIsNewOpen(true)}>
          <Plus className="size-4" />
          Nouvel utilisateur
        </Button>
      </header>

      <AdminSubnav />

      <section className="rounded-[24px] bg-card p-6 shadow-soft">
        <div className="mb-4">
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">Comptes du cabinet</h2>
          <p className="text-[13px] font-medium leading-[18px] text-muted">
            {activeCount} {activeCount > 1 ? 'comptes actifs' : 'compte actif'} sur ce cabinet.
          </p>
        </div>

        {loading ? (
          <p className="py-6 text-[15px] text-muted">Chargement des comptes…</p>
        ) : (
          <div className="divide-y divide-border">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5"
              >
                <div className="flex min-w-[240px] flex-1 items-center gap-3.5">
                  <AvatarBadge
                    initials={acc.initials}
                    tone={acc.status === 'DISABLED' ? 'amber' : 'teal'}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold leading-[22px] text-ink">
                      {acc.fullName}
                    </div>
                    <div className="text-[13px] leading-[18px] text-muted">
                      {acc.role === 'DENTIST' || acc.role === 'ASSISTANT'
                        ? acc.roleLabel
                        : `${acc.roleLabel} · ${acc.pcStation}`}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-[13px] font-medium text-muted">{acc.lastAccessLabel}</span>
                  <StatusPill
                    tone={
                      acc.status === 'ACTIVE' ? 'teal' : acc.status === 'LOCKED' ? 'amber' : 'rose'
                    }
                  >
                    {acc.status === 'ACTIVE'
                      ? 'Actif'
                      : acc.status === 'LOCKED'
                        ? 'Verrouillé'
                        : 'Désactivé'}
                  </StatusPill>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setTempPasswordIssued(null)
                      setSelectedAccount(acc)
                    }}
                  >
                    <span>Gérer</span>
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Nouvel utilisateur drawer */}
      <SlideOverDrawer
        open={isNewOpen}
        title="Nouvel utilisateur"
        subtitle="Créer un accès personnel pour un membre de l’équipe."
        onClose={() => setIsNewOpen(false)}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setIsNewOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" form="new-staff-form" loading={creating} loadingLabel="Création…">
              Créer le compte
            </Button>
          </>
        }
      >
        <form id="new-staff-form" onSubmit={handleCreateUser} className="flex flex-col gap-4">
          <Input
            label="Nom complet"
            required
            placeholder="Ex. Nadia Khelifi"
            value={newFullName}
            onChange={(e) => setNewFullName(e.target.value)}
          />
          <Input
            label="Identifiant de connexion"
            required
            placeholder="Ex. n.khelifi"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
          />
          <Select
            label="Rôle dans le cabinet"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as StaffRole)}
            options={[
              { value: 'INFORMATICIENNE', label: 'Informaticienne' },
              { value: 'RECEPTIONIST', label: 'Réceptionniste' },
              { value: 'ASSISTANT', label: 'Assistante' },
              { value: 'DENTIST', label: 'Dentiste' }
            ]}
          />
          <Select
            label="Poste habituel"
            value={newStation}
            onChange={(e) => setNewStation(e.target.value)}
            options={[
              { value: 'PC 1', label: 'PC 1' },
              { value: 'PC 2', label: 'PC 2' }
            ]}
          />
          <Input
            label="Mot de passe provisoire"
            kind="password"
            required
            helperText="L’utilisateur devra définir un nouveau mot de passe dès sa première connexion (A3)."
            value={newTempPassword}
            onChange={(e) => setNewTempPassword(e.target.value)}
          />
        </form>
      </SlideOverDrawer>

      {/* Gérer le compte drawer */}
      <SlideOverDrawer
        open={Boolean(selectedAccount)}
        title={selectedAccount?.fullName ?? ''}
        subtitle={
          selectedAccount
            ? `${selectedAccount.roleLabel} · Identifiant : ${selectedAccount.username}`
            : undefined
        }
        onClose={() => {
          setSelectedAccount(null)
          setTempPasswordIssued(null)
        }}
      >
        {selectedAccount && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between rounded-[16px] bg-app p-4">
              <div>
                <div className="text-[15px] font-bold text-ink">État du compte</div>
                <div className="text-[13px] text-muted">
                  Dernier accès : {selectedAccount.lastAccessLabel}
                </div>
              </div>
              <StatusPill tone={selectedAccount.status === 'ACTIVE' ? 'teal' : 'rose'}>
                {selectedAccount.status === 'ACTIVE' ? 'Actif' : 'Désactivé'}
              </StatusPill>
            </div>

            {tempPasswordIssued && (
              <Banner
                variant="info"
                title="Mot de passe provisoire généré"
                detail={`Communiquez ce code à usage unique : ${tempPasswordIssued}`}
              />
            )}

            <div className="flex flex-col gap-3">
              <Button
                type="button"
                variant="secondary"
                fullWidth
                onClick={() => handleResetPassword(selectedAccount)}
              >
                <KeyRound className="size-4" />
                Réinitialiser le mot de passe
              </Button>

              <Button
                type="button"
                variant="secondary"
                fullWidth
                onClick={() => {
                  try {
                    localStorage.removeItem(
                      `oralia_login_attempts_${selectedAccount.username.toLowerCase()}`
                    )
                  } catch {
                    // ignore
                  }
                  showToast({
                    title: `Compteur d’essais réinitialisé pour ${selectedAccount.fullName}`,
                    variant: 'success'
                  })
                }}
              >
                <LockOpen className="size-4" />
                Déverrouiller après échecs
              </Button>

              {selectedAccount.role !== 'DENTIST' && (
                <Button
                  type="button"
                  variant={selectedAccount.status === 'DISABLED' ? 'primary' : 'danger'}
                  fullWidth
                  onClick={() => setConfirmDisableTarget(selectedAccount)}
                >
                  {selectedAccount.status === 'DISABLED' ? (
                    <>
                      <UserCheck className="size-4" />
                      Réactiver le compte
                    </>
                  ) : (
                    <>
                      <ShieldOff className="size-4" />
                      Désactiver
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        )}
      </SlideOverDrawer>

      {/* Confirmation dialog naming the object (rule §7.6) */}
      <ModalDialog
        open={Boolean(confirmDisableTarget)}
        onClose={() => setConfirmDisableTarget(null)}
      >
        {confirmDisableTarget && (
          <div className="flex flex-col gap-4 p-7">
            <h2 className="text-[22px] font-bold leading-[30px] text-ink">
              {confirmDisableTarget.status === 'DISABLED'
                ? `Réactiver le compte de ${confirmDisableTarget.fullName} ?`
                : `Désactiver le compte de ${confirmDisableTarget.fullName} ?`}
            </h2>
            <p className="text-[15px] leading-[22px] text-muted">
              {confirmDisableTarget.status === 'DISABLED'
                ? 'Ce collaborateur pourra de nouveau ouvrir une session sur les postes du cabinet.'
                : 'Ce compte ne pourra plus se connecter au cabinet jusqu’à sa réactivation par le Dentiste.'}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setConfirmDisableTarget(null)}
              >
                Annuler
              </Button>
              <Button
                type="button"
                variant={confirmDisableTarget.status === 'DISABLED' ? 'primary' : 'danger'}
                onClick={() => handleToggleStatus(confirmDisableTarget)}
              >
                {confirmDisableTarget.status === 'DISABLED' ? 'Réactiver' : 'Désactiver le compte'}
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  )
}
