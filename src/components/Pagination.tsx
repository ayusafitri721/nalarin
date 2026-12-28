import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'

function pageNumbers(page: number, totalPages: number): Array<number | '...'> {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1)
  const keep = new Set([1, totalPages, page - 1, page, page + 1])
  const pages = [...keep].filter((value) => value >= 1 && value <= totalPages).sort((a, b) => a - b)
  const result: Array<number | '...'> = []
  pages.forEach((value, index) => {
    if (index > 0 && value - pages[index - 1] > 1) result.push('...')
    result.push(value)
  })
  return result
}

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onChange,
}: {
  page: number
  totalPages: number
  total: number
  pageSize: number
  onChange: (page: number) => void
}) {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
      <p className="text-xs text-muted">
        Menampilkan <strong className="text-ink">{start}-{end}</strong> dari <strong className="text-ink">{total}</strong>
      </p>
      {totalPages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Navigasi halaman">
          <button
            type="button"
            onClick={() => onChange(page - 1)}
            disabled={page <= 1}
            aria-label="Halaman sebelumnya"
            className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-accent-soft hover:text-accent disabled:opacity-40"
          >
            <CaretLeft size={16} />
          </button>
          {pageNumbers(page, totalPages).map((value, index) => value === '...' ? (
            <span key={`dot-${index}`} className="px-1 text-xs text-muted">…</span>
          ) : (
            <button
              key={value}
              type="button"
              onClick={() => onChange(value)}
              aria-current={value === page ? 'page' : undefined}
              className={cn(
                'grid h-8 min-w-8 place-items-center rounded-lg px-2 text-xs font-bold transition-colors',
                value === page ? 'bg-accent text-white' : 'text-muted hover:bg-accent-soft hover:text-accent',
              )}
            >
              {value}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Halaman berikutnya"
            className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-accent-soft hover:text-accent disabled:opacity-40"
          >
            <CaretRight size={16} />
          </button>
        </nav>
      )}
    </div>
  )
}
