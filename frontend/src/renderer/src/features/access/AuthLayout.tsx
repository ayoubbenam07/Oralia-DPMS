import type { ReactNode } from 'react'
import dotAccentsSvg from '../../assets/dot-accents.svg'
import mintRippleSvg from '../../assets/mint-ripple.svg'
import toothSvg from '../../assets/tooth.svg'
import traceShieldIcon from '../../assets/trace-shield.svg'
import traceToothIcon from '../../assets/trace-tooth.svg'

export interface AuthLayoutProps {
  children: ReactNode
  withIllustration?: boolean
  cardMaxWidthClass?: string
  showFooter?: boolean
  illustrationMuted?: boolean
}

/**
 * Shared full-screen light gradient layout matching Figma `A1`, `A4`, and `09 bis · Accès et reprise`.
 */
export function AuthLayout({
  children,
  withIllustration = false,
  cardMaxWidthClass = 'max-w-[590px]',
  showFooter = true,
  illustrationMuted = false
}: AuthLayoutProps): React.JSX.Element {
  return (
    <div
      className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 sm:py-9 lg:px-[76px] lg:pt-[66px] lg:pb-[59px]"
      style={{
        backgroundImage: 'linear-gradient(148deg, rgb(232, 248, 245) 0%, rgb(214, 240, 243) 70.72%)'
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
          className={[
            'flex w-full flex-col gap-[20px] rounded-[24px] bg-card px-5 py-7 shadow-card sm:p-[40px]',
            cardMaxWidthClass
          ].join(' ')}
        >
          {children}
        </section>

        {withIllustration && (
          <div
            className={[
              'relative hidden shrink-0 lg:block lg:size-[320px] xl:size-[430px]',
              illustrationMuted ? 'opacity-72' : ''
            ]
              .filter(Boolean)
              .join(' ')}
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
        )}
      </main>

      {showFooter ? (
        <footer className="inline-flex items-center gap-2">
          <img src={traceShieldIcon} alt="" width={20} height={20} />
          <span className="text-[13px] font-semibold leading-[18px] text-muted">
            Cabinet Dentaire Dr. Amine Benali · Bouira
          </span>
        </footer>
      ) : (
        <div aria-hidden="true" />
      )}
    </div>
  )
}
