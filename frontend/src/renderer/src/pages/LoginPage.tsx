import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { getSecurityPolicy } from '../api/admin.api'
import { Banner } from '../components/Banner'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { AuthLayout } from '../features/access/AuthLayout'
import { useAuth } from '../hooks/useAuth'
import { classifyApiError, SERVER_UNREACHABLE_MESSAGE } from '../lib/apiError'
import {
  getDetectedStation,
  hasSeenTour,
  needsFirstLoginPassword,
  wasUncleanShutdown
} from '../lib/accessSettings'

type LoginFailureMode = 'none' | 'invalid' | 'unreachable' | 'refused' | 'locked' | 'disabled'

const ATTEMPTS_PREFIX = 'oralia_login_attempts_'

function getStoredAttempts(username: string): number {
  if (!username) return 0
  try {
    const raw = localStorage.getItem(`${ATTEMPTS_PREFIX}${username.toLowerCase()}`)
    const parsed = raw ? Number(raw) : 0
    return Number.isFinite(parsed) ? parsed : 0
  } catch {
    return 0
  }
}

function setStoredAttempts(username: string, count: number): void {
  if (!username) return
  try {
    if (count <= 0) {
      localStorage.removeItem(`${ATTEMPTS_PREFIX}${username.toLowerCase()}`)
    } else {
      localStorage.setItem(`${ATTEMPTS_PREFIX}${username.toLowerCase()}`, String(count))
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * A1 / A1b / A1c / A1d / A1e · Connexion au cabinet (Figma 3:711 & 09 bis).
 */
export function LoginPage(): React.JSX.Element {
  const { login } = useAuth()
  const navigate = useNavigate()

  const maxAttempts = getSecurityPolicy().maxFailedAttempts
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [capsLockOn, setCapsLockOn] = useState(false)
  const [failureMode, setFailureMode] = useState<LoginFailureMode>('none')
  const [remainingAttempts, setRemainingAttempts] = useState(maxAttempts)
  const [errorDetail, setErrorDetail] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const detectedStation = getDetectedStation()

  const handleKeyState = (e: KeyboardEvent<HTMLInputElement>): void => {
    setCapsLockOn(e.getModifierState('CapsLock'))
  }

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    const cleanUsername = username.trim()
    setFailureMode('none')
    setErrorDetail(null)

    const priorAttempts = getStoredAttempts(cleanUsername)
    if (priorAttempts >= maxAttempts) {
      setFailureMode('locked')
      return
    }

    setIsSubmitting(true)
    try {
      await login({ username: cleanUsername, password })
      setStoredAttempts(cleanUsername, 0)

      if (needsFirstLoginPassword(cleanUsername)) {
        navigate('/first-login', { replace: true, state: { username: cleanUsername } })
        return
      }
      if (wasUncleanShutdown()) {
        navigate('/recovery', { replace: true })
        return
      }
      if (!hasSeenTour(cleanUsername)) {
        navigate('/welcome', { replace: true })
        return
      }
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const info = classifyApiError(err)
      const normalized = info.serverMessage.toLowerCase()

      if (
        info.status === 403 &&
        (normalized.includes('désactivé') ||
          normalized.includes('disabled') ||
          normalized.includes('inactive'))
      ) {
        setFailureMode('disabled')
        return
      }

      if (
        info.status === 423 ||
        normalized.includes('verrouillé') ||
        normalized.includes('locked')
      ) {
        setStoredAttempts(cleanUsername, maxAttempts)
        setFailureMode('locked')
        return
      }

      if (info.kind === 'unreachable' || info.kind === 'server_error') {
        setFailureMode('unreachable')
        return
      }

      if (info.kind === 'auth') {
        const nextAttempts = priorAttempts + 1
        setStoredAttempts(cleanUsername, nextAttempts)
        if (nextAttempts >= maxAttempts) {
          setFailureMode('locked')
        } else {
          setRemainingAttempts(maxAttempts - nextAttempts)
          setErrorDetail(info.serverMessage || null)
          setFailureMode('invalid')
        }
        return
      }

      setErrorDetail(info.serverMessage || null)
      setFailureMode('refused')
    } finally {
      setIsSubmitting(false)
    }
  }

  // A1c · Compte verrouillé après 5 essais (Figma 3:14598)
  if (failureMode === 'locked') {
    return (
      <AuthLayout>
        <Lock className="size-5 text-deep" aria-hidden="true" />
        <div className="flex flex-col gap-2">
          <h1 className="text-[32px] font-bold leading-[40px] text-ink">Compte verrouillé</h1>
          <p className="text-[15px] font-medium leading-[22px] text-muted">
            Le compte a été verrouillé après cinq essais.
          </p>
        </div>
        <Banner
          variant="medical"
          title="Accès temporairement bloqué"
          detail="Demandez au Dentiste de vous aider à retrouver l’accès."
        />
        <Button
          type="button"
          fullWidth
          onClick={() => {
            setFailureMode('none')
            setPassword('')
          }}
        >
          Retour à la connexion
        </Button>
      </AuthLayout>
    )
  }

  // A1d · Compte désactivé (Figma 3:14615)
  if (failureMode === 'disabled') {
    return (
      <AuthLayout>
        <Lock className="size-5 text-deep" aria-hidden="true" />
        <div className="flex flex-col gap-2">
          <h1 className="text-[32px] font-bold leading-[40px] text-ink">Compte désactivé</h1>
          <p className="text-[15px] font-medium leading-[22px] text-muted">
            Ce compte n’a plus accès au cabinet. Demandez au Dentiste d’en vérifier le statut.
          </p>
        </div>
        <Button
          type="button"
          fullWidth
          onClick={() => {
            setFailureMode('none')
            setPassword('')
          }}
        >
          Retour à la connexion
        </Button>
      </AuthLayout>
    )
  }

  // A1e · Chargement (Figma 3:14629)
  if (isSubmitting) {
    return (
      <AuthLayout>
        <Lock className="size-5 text-deep" aria-hidden="true" />
        <div className="flex flex-col gap-2">
          <h1 className="text-[32px] font-bold leading-[40px] text-ink">Espace cabinet</h1>
          <p className="text-[15px] font-medium leading-[22px] text-muted">
            Votre session s’ouvre sur le poste {detectedStation}.
          </p>
        </div>
        <Button type="button" fullWidth loading loadingLabel="Connexion en cours…">
          Connexion en cours…
        </Button>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout withIllustration cardMaxWidthClass="max-w-[468px]">
      <div className="flex flex-col gap-[6px]">
        <h1 className="text-[32px] font-bold leading-[40px] text-ink">Espace cabinet</h1>
        <p className="text-[15px] font-normal leading-[22px] text-muted">
          {failureMode === 'invalid'
            ? 'Vérifiez votre identifiant et votre mot de passe, puis réessayez.'
            : 'Connectez-vous pour ouvrir votre session.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-[19px]">
        <Input
          id="username"
          name="username"
          label="Identifiant"
          surface="app"
          required
          autoFocus
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Saisir votre identifiant"
        />

        <Input
          id="password"
          name="password"
          label="Mot de passe"
          kind="password"
          surface="app"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={handleKeyState}
          onKeyUp={handleKeyState}
          placeholder="Saisir votre mot de passe"
        />

        {capsLockOn && (
          <Banner
            variant="warning"
            title="Verr. Maj activée"
            detail="Vérifiez les majuscules avant de saisir votre mot de passe."
          />
        )}

        {failureMode === 'unreachable' && (
          <Banner variant="warning" title={SERVER_UNREACHABLE_MESSAGE} />
        )}

        {failureMode === 'refused' && (
          <Banner
            variant="medical"
            title="Connexion refusée"
            detail={errorDetail ?? 'Le serveur a refusé la demande de connexion.'}
          />
        )}

        {failureMode === 'invalid' && (
          <Banner
            variant="medical"
            title="Identifiants incorrects"
            detail={
              errorDetail
                ? `${errorDetail} · Il reste ${remainingAttempts} ${remainingAttempts > 1 ? 'tentatives' : 'tentative'} avant le verrouillage du compte.`
                : `Il reste ${remainingAttempts} ${remainingAttempts > 1 ? 'tentatives' : 'tentative'} avant le verrouillage du compte.`
            }
          />
        )}

        <Button type="submit" fullWidth>
          {failureMode !== 'none' ? 'Réessayer' : 'Se connecter'}
        </Button>
      </form>

      <div className="flex items-center justify-between gap-3 text-[13px] leading-[18px]">
        <button
          type="button"
          onClick={() => navigate('/forgot-password')}
          className="cursor-pointer font-bold text-deep hover:underline"
        >
          Mot de passe oublié ?
        </button>
        <span className="font-normal text-muted">Poste détecté : {detectedStation}</span>
      </div>
    </AuthLayout>
  )
}
