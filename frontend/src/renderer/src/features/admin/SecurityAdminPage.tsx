import { useState } from 'react'
import { History } from 'lucide-react'
import {
  getLoginAttemptsLog,
  getSecurityPolicy,
  saveSecurityPolicy,
  type LoginAttemptRecord
} from '../../api/admin.api'
import { Button } from '../../components/Button'
import { Select } from '../../components/Select'
import { SlideOverDrawer } from '../../components/SlideOverDrawer'
import { StatusPill } from '../../components/StatusPill'
import { useClinicStore } from '../../hooks/useClinicStore'
import { setAutoLockMinutes } from '../../lib/accessSettings'
import { AdminSubnav } from './AdminSubnav'

/**
 * M12 · Administration · Sécurité (Figma 5:33817).
 */
export function SecurityAdminPage(): React.JSX.Element {
  const { showToast } = useClinicStore()
  const initial = getSecurityPolicy()

  const [idleLockMinutes, setIdleLockMinutes] = useState(String(initial.idleLockMinutes))
  const [maxFailedAttempts, setMaxFailedAttempts] = useState(String(initial.maxFailedAttempts))
  const [minPasswordLength, setMinPasswordLength] = useState(String(initial.minPasswordLength))
  const [saving, setSaving] = useState(false)

  const [attemptsOpen, setAttemptsOpen] = useState(false)
  const [attempts, setAttempts] = useState<LoginAttemptRecord[]>([])

  const handleSave = async (): Promise<void> => {
    setSaving(true)
    try {
      const minutes = Number(idleLockMinutes)
      const policy = await saveSecurityPolicy({
        idleLockMinutes: minutes,
        maxFailedAttempts: Number(maxFailedAttempts),
        minPasswordLength: Number(minPasswordLength)
      })
      setAutoLockMinutes(policy.idleLockMinutes)
      showToast({
        title: 'Paramètres de sécurité enregistrés',
        detail: `Verrouillage automatique fixé à ${policy.idleLockMinutes} min.`,
        variant: 'success'
      })
    } finally {
      setSaving(false)
    }
  }

  const handleOpenAttempts = async (): Promise<void> => {
    const rows = await getLoginAttemptsLog()
    setAttempts(rows)
    setAttemptsOpen(true)
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[13px] font-semibold leading-[18px] text-deep">Administration</p>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Sécurité
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Contrôlez le verrouillage et la politique des mots de passe.
          </p>
        </div>

        <Button type="button" loading={saving} loadingLabel="Enregistrement…" onClick={handleSave}>
          Enregistrer les paramètres
        </Button>
      </header>

      <AdminSubnav />

      <section className="max-w-[624px] rounded-[24px] bg-card p-6 shadow-soft">
        <div className="mb-5">
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">
            Protection de la session
          </h2>
          <p className="text-[13px] font-medium leading-[18px] text-muted">
            Le verrouillage protège le dossier patient lorsqu’un poste est inoccupé.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <Select
            label="Verrouillage après inactivité"
            value={idleLockMinutes}
            onChange={(e) => setIdleLockMinutes(e.target.value)}
            options={[
              { value: '2', label: '2 min' },
              { value: '5', label: '5 min' },
              { value: '10', label: '10 min' },
              { value: '15', label: '15 min' }
            ]}
          />

          <Select
            label="Tentatives infructueuses autorisées"
            value={maxFailedAttempts}
            onChange={(e) => setMaxFailedAttempts(e.target.value)}
            options={[
              { value: '3', label: '3 essais' },
              { value: '5', label: '5 essais' },
              { value: '10', label: '10 essais' }
            ]}
          />

          <Select
            label="Longueur minimale du mot de passe"
            value={minPasswordLength}
            onChange={(e) => setMinPasswordLength(e.target.value)}
            options={[
              { value: '8', label: '8 caractères' },
              { value: '12', label: '12 caractères' },
              { value: '14', label: '14 caractères' }
            ]}
          />

          <div className="pt-2">
            <Button type="button" variant="secondary" onClick={handleOpenAttempts}>
              <History className="size-4" />
              Voir les tentatives de connexion
            </Button>
          </div>
        </div>
      </section>

      <SlideOverDrawer
        open={attemptsOpen}
        title="Sessions & tentatives de connexion"
        subtitle="Activité récente sur PC 1 et PC 2."
        onClose={() => setAttemptsOpen(false)}
      >
        <div className="flex flex-col gap-3">
          {attempts.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-1.5 rounded-[16px] border border-border bg-app/60 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-bold text-ink">
                  {item.username} · {item.station}
                </span>
                <StatusPill
                  tone={
                    item.outcome === 'SUCCESS'
                      ? 'teal'
                      : item.outcome === 'FAILED'
                        ? 'amber'
                        : 'rose'
                  }
                >
                  {item.outcome === 'SUCCESS'
                    ? 'Réussie'
                    : item.outcome === 'FAILED'
                      ? 'Échec'
                      : 'Verrouillé'}
                </StatusPill>
              </div>
              <p className="text-[13px] font-medium text-muted">{item.detail}</p>
              <p className="text-[12px] text-muted">{item.timestamp}</p>
            </div>
          ))}
        </div>
      </SlideOverDrawer>
    </div>
  )
}
