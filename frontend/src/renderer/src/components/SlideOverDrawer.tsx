import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface SlideOverDrawerProps {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

/**
 * Right slide-over drawer matching Figma `07 Panneaux & dialogues` (550px width + Voile clair).
 */
export function SlideOverDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer
}: SlideOverDrawerProps): React.JSX.Element | null {
  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-ink/18 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <button
        type="button"
        aria-label="Fermer le panneau"
        className="flex-1 cursor-default bg-transparent"
        onClick={onClose}
      />
      <aside className="flex h-full w-full max-w-[550px] flex-col border-l border-border bg-card shadow-card">
        <div className="flex items-start justify-between gap-4 px-8 pt-7 pb-4">
          <div className="min-w-0">
            <h2 id="drawer-title" className="text-[24px] font-bold leading-[32px] text-ink">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-[15px] font-normal leading-[22px] text-muted">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-muted transition hover:bg-app hover:text-ink"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-8 py-4">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-3 border-t border-border px-8 py-5">
            {footer}
          </div>
        )}
      </aside>
    </div>
  )
}
