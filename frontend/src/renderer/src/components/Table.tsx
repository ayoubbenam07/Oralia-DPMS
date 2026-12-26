import type { ReactNode } from 'react'

export interface TableColumn<T> {
  key: string
  header: string
  align?: 'left' | 'right' | 'center'
  widthClass?: string
  render: (row: T) => ReactNode
}

export interface TableProps<T> {
  columns: TableColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string
  onRowClick?: (row: T) => void
  emptyText?: string
  className?: string
}

/**
 * Clean data table respecting calm density (≥ 13px text, soft hairline separators).
 */
export function Table<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  emptyText = 'Aucune donnée à afficher.',
  className = ''
}: TableProps<T>): React.JSX.Element {
  return (
    <div
      className={[
        'w-full overflow-x-auto rounded-[20px] border border-border bg-card shadow-soft',
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-border bg-app/60">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={[
                  'px-4 py-3 text-[13px] font-semibold leading-[18px] text-muted',
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                      ? 'text-center'
                      : 'text-left',
                  col.widthClass ?? ''
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-8 text-center text-[15px] font-medium text-muted"
              >
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={[
                  'transition-colors',
                  onRowClick ? 'cursor-pointer hover:bg-tint/60' : 'hover:bg-app/50'
                ].join(' ')}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={[
                      'px-4 py-3.5 text-[15px] leading-[22px] text-ink',
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left',
                      col.widthClass ?? ''
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
