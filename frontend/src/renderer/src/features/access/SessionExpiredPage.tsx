import { useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { Button } from '../../components/Button'
import { AuthLayout } from './AuthLayout'

/**
 * A5 · Votre session a expiré (Figma 3:14491).
 */
export function SessionExpiredPage(): React.JSX.Element {
  const navigate = useNavigate()

  return (
    <AuthLayout>
      <Lock className="size-5 text-deep" aria-hidden="true" />
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] font-bold leading-[40px] text-ink">Votre session a expiré</h1>
        <p className="text-[15px] font-medium leading-[22px] text-muted">
          Reconnectez-vous pour reprendre votre travail au cabinet.
        </p>
      </div>
      <Button type="button" fullWidth onClick={() => navigate('/login', { replace: true })}>
        Se reconnecter
      </Button>
    </AuthLayout>
  )
}
