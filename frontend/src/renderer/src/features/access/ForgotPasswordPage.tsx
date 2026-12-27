import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { requestPasswordReset } from '../../api/auth.api'
import { Banner } from '../../components/Banner'
import { Button } from '../../components/Button'
import { Input } from '../../components/Input'
import { AuthLayout } from './AuthLayout'

/**
 * A2 · Mot de passe oublié (Figma 3:14452).
 */
export function ForgotPasswordPage(): React.JSX.Element {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleNotifyDentist = async (): Promise<void> => {
    if (!username.trim()) return
    setLoading(true)
    try {
      await requestPasswordReset(username.trim())
      setSent(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <Lock className="size-5 text-deep" aria-hidden="true" />
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] font-bold leading-[40px] text-ink">Mot de passe oublié</h1>
        <p className="text-[15px] font-medium leading-[22px] text-muted">
          Demandez au Dentiste de réinitialiser votre mot de passe.
        </p>
      </div>

      {sent ? (
        <Banner
          variant="info"
          title="Demande enregistrée"
          detail={`Le Dentiste pourra réinitialiser le compte « ${username.trim()} » depuis Administration > Utilisateurs.`}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <Input
            label="Votre identifiant (optionnel)"
            placeholder="Ex. y.haddad"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          {username.trim().length > 0 && (
            <Button
              type="button"
              variant="secondary"
              loading={loading}
              onClick={handleNotifyDentist}
            >
              Signaler la demande au Dentiste
            </Button>
          )}
        </div>
      )}

      <Button type="button" fullWidth onClick={() => navigate('/login')}>
        Retour à la connexion
      </Button>
    </AuthLayout>
  )
}
