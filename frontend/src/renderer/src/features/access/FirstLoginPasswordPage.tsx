import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { getSecurityPolicy } from '../../api/admin.api'
import { changeInitialPassword } from '../../api/auth.api'
import { Banner } from '../../components/Banner'
import { Button } from '../../components/Button'
import { Input } from '../../components/Input'
import { useAuth } from '../../hooks/useAuth'
import { hasSeenTour, setFirstLoginPasswordRequired } from '../../lib/accessSettings'
import { AuthLayout } from './AuthLayout'

/**
 * A3 · Nouveau mot de passe — première connexion (Figma 3:14466).
 */
export function FirstLoginPasswordPage(): React.JSX.Element {
  const { user, persona } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const stateUsername = (location.state as { username?: string } | null)?.username

  const targetUsername = stateUsername || user?.username || persona.username

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const minLength = getSecurityPolicy().minPasswordLength
  const hasMinLength = password.length >= minLength
  const hasLetter = /[a-zA-Z]/.test(password)
  const hasDigit = /\d/.test(password)
  const isStrong = hasMinLength && hasLetter && hasDigit
  const passwordsMatch = password.length > 0 && password === confirmPassword

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    setError(null)
    if (!isStrong) {
      setError(
        `Le mot de passe doit contenir au moins ${minLength} caractères, une lettre et un chiffre.`
      )
      return
    }
    if (!passwordsMatch) {
      setError('Les deux mots de passe ne correspondent pas.')
      return
    }

    setSaving(true)
    try {
      await changeInitialPassword({ username: targetUsername, newPassword: password })
      setFirstLoginPasswordRequired(targetUsername, false)
      const userId = user?.id ?? targetUsername
      if (!hasSeenTour(userId)) {
        navigate('/welcome', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch {
      setError('Impossible d’enregistrer le mot de passe. Réessayez.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AuthLayout>
      <Lock className="size-5 text-deep" aria-hidden="true" />
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] font-bold leading-[40px] text-ink">Nouveau mot de passe</h1>
        <p className="text-[15px] font-medium leading-[22px] text-muted">
          Créez un mot de passe pour protéger votre session sur le poste du cabinet.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input
          label="Nouveau mot de passe"
          kind="password"
          required
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Saisir votre mot de passe"
        />

        <Input
          label="Confirmation"
          kind="password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Saisir à nouveau le mot de passe"
          error={
            confirmPassword.length > 0 && !passwordsMatch
              ? 'Les mots de passe saisis ne sont pas identiques.'
              : undefined
          }
        />

        <Banner
          variant={isStrong ? 'info' : 'warning'}
          title={isStrong ? 'Résistance conforme ✓' : 'Résistance à vérifier'}
          detail={`Au moins ${minLength} caractères · une lettre et un chiffre.`}
        />

        {error && <Banner variant="medical" title="Vérification requise" detail={error} />}

        <Button type="submit" fullWidth loading={saving} loadingLabel="Enregistrement…">
          Enregistrer le mot de passe
        </Button>
      </form>
    </AuthLayout>
  )
}
