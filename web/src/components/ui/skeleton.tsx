import { cn } from '@/lib/utils'

/** Khối skeleton shimmer sweep — dùng thay mọi spinner/pulse tự chế. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('skeleton rounded-md', className)} />
}

/** Grid card truyện đang tải — khớp layout SeriesCardTile. */
export function SeriesGridSkeleton({
  count = 8,
  className,
}: {
  count?: number
  className?: string
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4',
        className
      )}
      aria-busy="true"
      aria-label="Đang tải danh sách truyện"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="aspect-[3/4] rounded-lg" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-2/5" />
        </div>
      ))}
    </div>
  )
}

/** Hàng ngang carousel đang tải. */
export function SeriesRowSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex gap-4 overflow-hidden pb-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="w-36 shrink-0 space-y-2">
          <Skeleton className="aspect-[3/4] rounded-lg" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      ))}
    </div>
  )
}

/** Danh sách item ngang (generic). */
export function ListRowSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex gap-3 rounded-lg bg-card/50 p-3 ring-1 ring-border/40">
          <Skeleton className="h-16 w-12 shrink-0 rounded-md" />
          <div className="flex-1 space-y-2 py-1">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3 w-2/5" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Thẻ tiến độ đọc — khớp ProgressCard trong Thư viện › Đang đọc. */
export function ReadingProgressSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Đang tải tiến độ đọc">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-lg bg-card/50 p-3 ring-1 ring-border/40">
          <div className="flex gap-3">
            <Skeleton className="h-16 w-12 shrink-0 rounded-md" />
            <div className="flex-1 space-y-2 py-1">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-3 w-2/5" />
            </div>
          </div>
          <div className="mt-2">
            <Skeleton className="h-1 w-full rounded-full" />
            <Skeleton className="mt-1 ml-auto h-3 w-8" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Grid card compact — khớp SeriesCardCompact (Yêu thích / Hoàn thành). */
export function SeriesCompactGridSkeleton({
  count = 4,
  className,
}: {
  count?: number
  className?: string
}) {
  return (
    <div
      className={cn('grid gap-3 sm:grid-cols-2', className)}
      aria-busy="true"
      aria-label="Đang tải danh sách truyện"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex gap-3 rounded-lg bg-card/50 p-2 ring-1 ring-border/40">
          <Skeleton className="h-16 w-12 shrink-0 rounded-md" />
          <div className="min-w-0 flex-1 space-y-2 py-1">
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Hero trang chi tiết truyện đang tải — bố cục 2 cột như SeriesDetailHeader. */
export function SeriesHeroSkeleton() {
  return (
    <div className="rounded-2xl bg-foreground/[0.03] p-1.5 ring-1 ring-border/40">
      <div className="grid gap-8 p-5 sm:p-6 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
        <aside className="mx-auto w-full max-w-48 space-y-3.5 lg:mx-0">
          <Skeleton className="aspect-[3/4] w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="mx-auto h-3 w-3/4" />
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </aside>
        <div className="min-w-0 space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-20 w-full" />
          <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-2 border-b border-border/30 py-3">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <Skeleton className="h-6 w-14 rounded-full" />
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-28 rounded-full" />
            <Skeleton className="h-9 w-28 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  )
}
