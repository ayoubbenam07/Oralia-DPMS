export interface SkeletonProps {
  lines?: number
  className?: string
}

/**
 * Calm skeleton bars mapped to Figma `États de contenu · Chargement` (5:37185).
 */
export function Skeleton({ lines = 2, className = '' }: SkeletonProps): React.JSX.Element {
  const widths = ['w-[220px] max-w-full', 'w-[146px] max-w-full', 'w-[184px] max-w-full']

  return (
    <div
      className={['flex flex-col gap-2', className].filter(Boolean).join(' ')}
      aria-hidden="true"
    >
      {Array.from({ length: lines }, (_, idx) => (
        <div
          key={idx}
          className={[
            'h-[6px] rounded-[8px] bg-border motion-safe:animate-pulse',
            widths[idx % widths.length]
          ].join(' ')}
        />
      ))}
    </div>
  )
}

export function SkeletonCard({ className = '' }: { className?: string }): React.JSX.Element {
  return (
    <div
      aria-hidden="true"
      className={['flex flex-col gap-3 rounded-[24px] bg-card p-6 shadow-soft', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="size-9 rounded-[12px] bg-tint motion-safe:animate-pulse" />
      <div className="h-5 w-48 max-w-full rounded-[8px] bg-border motion-safe:animate-pulse" />
      <div className="h-3.5 w-72 max-w-full rounded-[8px] bg-app motion-safe:animate-pulse" />
      <Skeleton lines={2} className="pt-1" />
    </div>
  )
}
