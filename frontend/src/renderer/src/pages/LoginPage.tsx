import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AxiosError } from 'axios'
import { Button } from '../components/Button'
import { useAuth } from '../hooks/useAuth'
import traceToothIcon from '../assets/trace-tooth.svg'
import traceEyeIcon from '../assets/trace-eye.svg'
import traceShieldIcon from '../assets/trace-shield.svg'
import mintRippleSvg from '../assets/mint-ripple.svg'
import toothSvg from '../assets/tooth.svg'
import dotAccentsSvg from '../assets/dot-accents.svg'

export function LoginPage(): React.JSX.Element {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    setError(null)
    setInfoMessage(null)
    setIsSubmitting(true)

    try {
      await login({ username: username.trim(), password })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>
      setError(axiosErr.response?.data?.message || 'Identifiant ou mot de passe incorrect')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleForgotPassword = (): void => {
    setError(null)
    setInfoMessage('Contactez l’administrateur du cabinet pour réinitialiser votre mot de passe.')
  }

  return (
    <div
      className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 sm:py-9 lg:px-[76px] lg:pt-[66px] lg:pb-[59px]"
      style={{
        backgroundImage:
          'linear-gradient(148deg, rgb(232, 248, 245) 0%, rgb(214, 240, 243) 70.72%)'
      }}
    >
      <header className="inline-flex items-center gap-[10px]" aria-label="Identité du cabinet">
        <div className="flex size-[42px] shrink-0 items-center justify-center rounded-[12px] bg-mint">
          <img src={traceToothIcon} alt="" width={22} height={22} className="block size-[22px]" />
        </div>
        <span className="text-[24px] font-bold leading-[32px] text-ink">Oralia</span>
      </header>

      <main className="flex items-center justify-center gap-12 py-8 xl:gap-[91px]">
        <section
          className="flex w-full max-w-[468px] flex-col gap-[19px] rounded-[24px] bg-card px-5 py-7 shadow-card sm:p-[40px]"
          aria-labelledby="login-heading"
        >
          <div className="flex flex-col gap-[6px]">
            <h1 id="login-heading" className="text-[32px] font-bold leading-[40px] text-ink">
              Espace cabinet
            </h1>
            <p className="text-[15px] font-normal leading-[22px] text-muted">
              Connectez-vous pour ouvrir votre session.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-[13px] leading-[18px] text-red-700"
            >
              {error}
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="rounded-[8px] bg-mint px-3 py-2 text-[13px] leading-[18px] text-ink"
            >
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-[19px]">
            <div className="flex flex-col gap-[7px]">
              <label
                htmlFor="username"
                className="text-[15px] font-semibold leading-[22px] text-ink"
              >
                Identifiant
              </label>
              <div className="flex min-h-[46px] items-center gap-2 rounded-[8px] border border-border bg-app px-3 transition focus-within:border-deep focus-within:ring-3 focus-within:ring-deep/12">
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  autoFocus
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Saisir votre identifiant"
                  className="min-w-0 flex-1 bg-transparent py-[11px] text-[15px] font-normal leading-[22px] text-ink outline-none placeholder:text-muted"
                />
              </div>
            </div>

            <div className="flex flex-col gap-[7px]">
              <label
                htmlFor="password"
                className="text-[15px] font-semibold leading-[22px] text-ink"
              >
                Mot de passe
              </label>
              <div className="flex min-h-[46px] items-center gap-2 rounded-[8px] border border-border bg-app px-3 transition focus-within:border-deep focus-within:ring-3 focus-within:ring-deep/12">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Saisir votre mot de passe"
                  className="min-w-0 flex-1 bg-transparent py-[11px] text-[15px] font-normal leading-[22px] text-ink outline-none placeholder:text-muted"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                  }
                  aria-pressed={showPassword}
                  className="inline-flex size-[20px] shrink-0 cursor-pointer items-center justify-center opacity-85 transition-opacity hover:opacity-100"
                >
                  <img src={traceEyeIcon} alt="" width={20} height={20} />
                </button>
              </div>
            </div>

            <Button type="submit" fullWidth disabled={isSubmitting}>
              {isSubmitting ? 'Connexion...' : 'Se connecter'}
            </Button>
          </form>

          <div className="flex items-center justify-between gap-3 text-[13px] leading-[18px]">
            <button
              type="button"
              onClick={handleForgotPassword}
              className="cursor-pointer font-bold text-deep hover:underline"
            >
              Mot de passe oublié ?
            </button>
            <span className="font-normal text-muted">Poste détecté : PC 1</span>
          </div>
        </section>

        <div
          className="relative hidden shrink-0 lg:block lg:size-[320px] xl:size-[430px]"
          aria-hidden="true"
        >
          <div className="absolute inset-[21.16%_20.7%_20.23%_20.7%]">
            <img src={mintRippleSvg} alt="" className="block size-full" />
          </div>
          <div className="absolute inset-[25.31%_28.53%_23.48%_28.56%]">
            <img src={toothSvg} alt="" className="block size-full" />
          </div>
          <div className="absolute inset-[39.42%_18.26%_36.16%_17.56%]">
            <img src={dotAccentsSvg} alt="" className="block size-full" />
          </div>
        </div>
      </main>

      <footer className="inline-flex items-center gap-2">
        <img src={traceShieldIcon} alt="" width={20} height={20} />
        <span className="text-[13px] font-semibold leading-[18px] text-muted">
          Cabinet Dentaire Dr. Amine Benali · Bouira
        </span>
      </footer>
    </div>
  )
}
