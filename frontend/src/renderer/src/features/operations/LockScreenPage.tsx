import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { verifyUnlockPassword } from '../../api/auth.api'
import { AvatarBadge } from '../../components/AvatarBadge'
import { Banner } from '../../components/Banner'
import { Button } from '../../components/Button'
import { Input } from '../../components/Input'
import { AuthLayout } from '../access/AuthLayout'
import { useAuth } from '../../hooks/useAuth'
import { getAutoLockMinutes } from '../../lib/accessSettings'
import { classifyApiError, SERVER_UNREACHABLE_MESSAGE } from '../../lib/apiError'

/**
 * A4 · Session verrouillée (Figma 3:713 & role variants in 11 Prototype).
 */
export function LockScreenPage(): React.JSX.Element {
  const { persona, isDevBypass, unlockSession, logout } = useAuth()
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [capsLockOn, setCapsLockOn] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isVerifying, setIsVerifying] = useState(false)

  const autoLockMinutes = getAutoLockMinutes()

  const handleKeyState = (e: KeyboardEvent<HTMLInputElement>): void => {
    setCapsLockOn(e.getModifierState('CapsLock'))
  }

  const handleUnlock = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    setError(null)
    if (!password.trim()) {
      setError('Saisissez votre mot de passe pour déverrouiller la session.')
      return
    }
    setIsVerifying(true)
    try {
      const ok = await verifyUnlockPassword(persona.username, password, isDevBypass)
      if (!ok) {
        setError('Mot de passe incorrect. Vérifiez votre saisie et réessayez.')
        return
      }
      unlockSession()
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const info = classifyApiError(err)
      if (info.kind === 'unreachable' || info.kind === 'server_error') {
        setError(SERVER_UNREACHABLE_MESSAGE)
      } else {
        setError('Déverrouillage refusé par le serveur.')
      }
    } finally {
      setIsVerifying(false)
    }
  }

  return (
    <AuthLayout withIllustration illustrationMuted cardMaxWidthClass="max-w-[468px]">
      <div className="flex flex-col gap-[6px]">
        <h1 className="text-[32px] font-bold leading-[40px] text-ink">Session verrouillée</h1>
        <p className="text-[15px] font-normal leading-[22px] text-muted">
          Votre session a été protégée après {autoLockMinutes} min d’inactivité.
        </p>
      </div>

      <div className="flex items-center gap-3 rounded-[12px] bg-app p-3">
        <AvatarBadge initials={persona.initials} tone="teal" size="md" />
        <div>
          <div className="text-[15px] font-bold leading-[22px] text-ink">{persona.fullName}</div>
          <div className="text-[13px] leading-[18px] text-muted">
            {persona.roleLabel} · {persona.pcStation}
          </div>
        </div>
      </div>

      <form onSubmit={handleUnlock} className="flex flex-col gap-[19px]">
        <Input
          id="lock-pw"
          label="Mot de passe"
          kind="password"
          surface="app"
          autoFocus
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
            detail="Vérifiez les majuscules avant de déverrouiller."
          />
        )}

        {error && <Banner variant="medical" title="Déverrouillage refusé" detail={error} />}

        <Button type="submit" fullWidth loading={isVerifying} loadingLabel="Vérification…">
          Déverrouiller
        </Button>
      </form>

      <div className="flex items-center justify-between gap-3 text-[13px] leading-[18px]">
        <button
          type="button"
          onClick={() => {
            logout()
            navigate('/login', { replace: true })
          }}
          className="cursor-pointer font-bold text-deep hover:underline"
        >
          Changer d’utilisateur
        </button>
        <span className="text-muted">Poste détecté : {persona.pcStation}</span>
      </div>
    </AuthLayout>
  )
}
