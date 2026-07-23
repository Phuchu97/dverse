import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { btnGhostPill } from '@/lib/button-styles'
import { cn } from '@/lib/utils'

type ListPaginationProps = {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  className?: string
}

export function ListPagination({
  page,
  pageSize,
  total,
  onPageChange,
  className,
}: ListPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  if (total <= pageSize) return null

  return (
    <nav
      className={cn('flex items-center justify-between gap-4 pt-4', className)}
      aria-label="Phân trang"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
      >
        ← Trước
      </button>
      <span className="font-mono text-xs tabular-nums text-muted">
        Trang {page} / {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
      >
        Sau →
      </button>
    </nav>
  )
}

type ViewAllRailCardProps = {
  href: string
  label?: string
  className?: string
}

/** Ô trống cuối rail — CTA xem tất cả ở giữa */
export function ViewAllRailCard({
  href,
  label = 'Xem tất cả',
  className,
}: ViewAllRailCardProps) {
  return (
    <div className={cn('w-[148px] shrink-0 snap-start sm:w-[168px]', className)}>
      <Link
        href={href}
        className="group block transition-transform duration-300 active:scale-[0.98]"
      >
        <div className="rounded-xl bg-foreground/[0.02] p-1 ring-1 ring-dashed ring-border/55 transition-all duration-300 group-hover:ring-accent/35">
          <div className="relative flex aspect-[3/4] flex-col items-center justify-center rounded-[calc(var(--radius-xl)-0.25rem)] bg-card/40 px-3">
            <span className={cn('inline-flex items-center gap-1 text-xs font-medium', btnGhostPill)}>
              {label}
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                strokeWidth={1.5}
              />
            </span>
          </div>
        </div>
        <p className="mt-2 text-center text-sm font-medium text-muted transition-colors group-hover:text-foreground">
          Thư viện
        </p>
      </Link>
    </div>
  )
}
