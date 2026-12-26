import { ChevronLeft, ChevronRight } from 'lucide-react'

export interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  totalItems?: number
  className?: string
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  totalItems,
  className = ''
}: PaginationProps): React.JSX.Element {
  const safeTotal = Math.max(1, totalPages)
  const pages = Array.from({ length: safeTotal }, (_, i) => i + 1)

  return (
    <nav
      aria-label="Pagination"
      className={['flex flex-wrap items-center justify-between gap-3', className]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="text-[13px] font-medium leading-[18px] text-muted">
        Page {page} sur {safeTotal}
        {typeof totalItems === 'number' ? ` · ${totalItems} éléments` : ''}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Page précédente"
          className="inline-flex size-10 cursor-pointer items-center justify-center rounded-[10px] border border-border bg-card text-ink transition hover:bg-app disabled:cursor-not-allowed disabled:bg-app disabled:text-muted"
        >
          <ChevronLeft className="size-4" />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={[
              'inline-flex size-10 cursor-pointer items-center justify-center rounded-[10px] text-[13px] font-bold transition',
              p === page
                ? 'bg-mint text-deep'
                : 'border border-border bg-card text-muted hover:bg-tint hover:text-deep'
            ].join(' ')}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= safeTotal}
          onClick={() => onPageChange(page + 1)}
          aria-label="Page suivante"
          className="inline-flex size-10 cursor-pointer items-center justify-center rounded-[10px] border border-border bg-card text-ink transition hover:bg-app disabled:cursor-not-allowed disabled:bg-app disabled:text-muted"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </nav>
  )
}
