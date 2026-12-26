import { useState } from 'react'
import { Button } from '../../components/Button'
import { Select } from '../../components/Select'
import { useClinicStore } from '../../hooks/useClinicStore'
import {
  getAppearancePreferences,
  saveAppearancePreferences,
  type DensityMode,
  type TextSizeMode
} from '../../lib/appearanceSettings'
import { AdminSubnav } from './AdminSubnav'

/**
 * M11 · Administration · Apparence (Figma 5:33604).
 */
export function AppearanceAdminPage(): React.JSX.Element {
  const { showToast } = useClinicStore()
  const initial = getAppearancePreferences()

  const [density, setDensity] = useState<DensityMode>(initial.density)
  const [textSize, setTextSize] = useState<TextSizeMode>(initial.textSize)
  const [reduceMotion, setReduceMotion] = useState<boolean>(initial.reduceMotion)

  const handleApply = (): void => {
    saveAppearancePreferences({ density, textSize, reduceMotion })
    showToast({
      title: 'Préférences d’affichage appliquées',
      detail: 'Réglages enregistrés sur ce poste.',
      variant: 'success'
    })
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[13px] font-semibold leading-[18px] text-deep">Administration</p>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Apparence
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Adaptez le confort de lecture sur votre poste.
          </p>
        </div>

        <Button type="button" onClick={handleApply}>
          Appliquer les préférences
        </Button>
      </header>

      <AdminSubnav />

      <section className="max-w-[624px] rounded-[24px] bg-card p-6 shadow-soft">
        <div className="mb-5">
          <h2 className="text-[20px] font-bold leading-[28px] text-ink">Préférences d’affichage</h2>
          <p className="text-[13px] font-medium leading-[18px] text-muted">
            Ces choix s’appliquent uniquement à ce poste.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <Select
            label="Densité"
            value={density}
            onChange={(e) => setDensity(e.target.value as DensityMode)}
            options={[
              { value: 'comfortable', label: 'Confortable' },
              { value: 'compact', label: 'Compacte' }
            ]}
          />

          <Select
            label="Taille du texte"
            value={textSize}
            onChange={(e) => setTextSize(e.target.value as TextSizeMode)}
            options={[
              { value: 'standard', label: 'Standard — 15 px' },
              { value: 'large', label: 'Agrandie — 16 px' }
            ]}
          />

          <Select
            label="Réduire les animations"
            value={reduceMotion ? 'enabled' : 'disabled'}
            onChange={(e) => setReduceMotion(e.target.value === 'enabled')}
            options={[
              { value: 'disabled', label: 'Désactivé' },
              { value: 'enabled', label: 'Activé' }
            ]}
          />
        </div>
      </section>
    </div>
  )
}
