import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AvatarBadge } from '../../components/AvatarBadge'
import { Button } from '../../components/Button'
import { useAuth } from '../../hooks/useAuth'
import dotAccentsSvg from '../../assets/dot-accents.svg'
import mintRippleSvg from '../../assets/mint-ripple.svg'
import toothSvg from '../../assets/tooth.svg'
import traceEyeIcon from '../../assets/trace-eye.svg'
import traceShieldIcon from '../../assets/trace-shield.svg'
import traceToothIcon from '../../assets/trace-tooth.svg'

export function LockScreenPage(): React.JSX.Element {
  const { persona, unlockSession, logout } = useAuth()
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const handleUnlock = (e: FormEvent): void => {
    e.preventDefault()
    unlockSession()
    navigate('/dashboard', { replace: true })
  }

  return (
    <div
      className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 sm:py-9 lg:px-[76px] lg:pt-[66px] lg:pb-[59px]"
      style={{
        backgroundImage: 'linear-gradient(148deg, rgb(232, 248, 245) 0%, rgb(214, 240, 243) 70.72%)'
      }}
    >
      <header className="inline-flex items-center gap-[10px]">
        <div className="flex size-[42px] shrink-0 items-center justify-center rounded-[12px] bg-mint">
          <img src={traceToothIcon} alt="" width={22} height={22} className="size-[22px]" />
        </div>
        <span className="text-[24px] font-bold leading-[32px] text-ink">Oralia</span>
      </header>

      <main className="flex items-center justify-center gap-12 py-8 xl:gap-[91px]">
        <section className="flex w-full max-w-[468px] flex-col gap-[19px] rounded-[24px] bg-card p-7 shadow-card sm:p-[40px]">
          <div className="flex flex-col gap-[6px]">
            <h1 className="text-[32px] font-bold leading-[40px] text-ink">Session verrouillée</h1>
            <p className="text-[15px] font-normal leading-[22px] text-muted">
              Votre session a été protégée après 5 min d’inactivité.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-[12px] bg-app p-3">
            <AvatarBadge initials={persona.initials} tone="teal" size="md" />
            <div>
              <div className="text-[15px] font-bold leading-[22px] text-ink">
                {persona.fullName}
              </div>
              <div className="text-[13px] leading-[18px] text-muted">
                {persona.roleLabel} · {persona.pcStation}
              </div>
            </div>
          </div>

          <form onSubmit={handleUnlock} className="flex flex-col gap-[19px]">
            <div className="flex flex-col gap-[7px]">
              <label
                htmlFor="lock-pw"
                className="text-[15px] font-semibold leading-[22px] text-ink"
              >
                Mot de passe
              </label>
              <div className="flex min-h-[46px] items-center gap-2 rounded-[8px] border border-border bg-app px-3 focus-within:border-deep focus-within:ring-3 focus-within:ring-deep/12">
                <input
                  id="lock-pw"
                  type={showPassword ? 'text' : 'password'}
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Saisir votre mot de passe"
                  className="min-w-0 flex-1 bg-transparent py-[11px] text-[15px] text-ink outline-none placeholder:text-muted"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="inline-flex size-[20px] shrink-0 cursor-pointer items-center justify-center opacity-85 hover:opacity-100"
                >
                  <img src={traceEyeIcon} alt="" width={20} height={20} />
                </button>
              </div>
            </div>

            <Button type="submit" fullWidth>
              Déverrouiller
            </Button>
          </form>

          <div className="flex items-center justify-between gap-3 text-[13px] leading-[18px]">
            <button
              type="button"
              onClick={() => {
                logout()
                navigate('/login')
              }}
              className="cursor-pointer font-bold text-deep hover:underline"
            >
              Changer d’utilisateur
            </button>
            <span className="text-muted">Poste détecté : {persona.pcStation}</span>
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
