import { useEffect, type ReactNode } from 'react'

interface ModalDialogProps {
  open: boolean
  onClose: () => void
  children: ReactNode
  maxWidthClass?: string
}

export function ModalDialog({
  open,
  onClose,
  children,
  maxWidthClass = 'max-w-[540px]'
}: ModalDialogProps): React.JSX.Element | null {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/20 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className={['w-full rounded-[24px] bg-card shadow-card', maxWidthClass].join(' ')}>
        {children}
      </div>
    </div>
  )
}
