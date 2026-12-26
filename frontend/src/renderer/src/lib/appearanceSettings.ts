export type DensityMode = 'comfortable' | 'compact'
export type TextSizeMode = 'standard' | 'large'

export interface AppearancePreferences {
  density: DensityMode
  textSize: TextSizeMode
  reduceMotion: boolean
}

const APPEARANCE_KEY = 'oralia_appearance_prefs_v1'

export const DEFAULT_APPEARANCE: AppearancePreferences = {
  density: 'comfortable',
  textSize: 'standard',
  reduceMotion:
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export function getAppearancePreferences(): AppearancePreferences {
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY)
    if (!raw) return DEFAULT_APPEARANCE
    const parsed = JSON.parse(raw) as Partial<AppearancePreferences>
    return {
      density: parsed.density === 'compact' ? 'compact' : 'comfortable',
      textSize: parsed.textSize === 'large' ? 'large' : 'standard',
      reduceMotion:
        typeof parsed.reduceMotion === 'boolean'
          ? parsed.reduceMotion
          : DEFAULT_APPEARANCE.reduceMotion
    }
  } catch {
    return DEFAULT_APPEARANCE
  }
}

export function applyAppearancePreferences(prefs: AppearancePreferences): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.setAttribute('data-density', prefs.density)
  root.setAttribute('data-text-size', prefs.textSize)
  root.setAttribute('data-reduce-motion', String(prefs.reduceMotion))
}

export function saveAppearancePreferences(prefs: AppearancePreferences): void {
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(prefs))
  } catch {
    // ignore storage errors
  }
  applyAppearancePreferences(prefs)
}
