import { cn } from '@/lib/utils'

/** Khối skeleton shimmer sweep — dùng thay mọi spinner/pulse tự chế. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('skeleton rounded-md', className)} />
}

/**
 * Thẻ truyện đang tải — mirror 1:1 SeriesCardTile (series-card.tsx):
 * bezel ngoài `rounded-xl p-1 ring-1` → cover `aspect-[3/4]` → tiêu đề `mt-2`
 * (text-sm/leading-snug = 1.375em) → hàng meta `mt-0.5` (cao 14px = icon h-3.5).
 * Giữ đúng các con số này thì lúc dữ liệu về không đội layout lên.
 */
export function SeriesCardTileSkeleton({ withMeta = false }: { withMeta?: boolean }) {
  return (
    <div>
      <div className="rounded-xl bg-foreground/[0.03] p-1 ring-1 ring-border/40">
        <Skeleton className="aspect-[3/4] w-full rounded-[calc(var(--radius-xl)-0.25rem)]" />
      </div>
      {/* text-sm để `em` khớp font-size thật của <h3> */}
      <div className="mt-2 text-sm">
        <Skeleton className="h-[1.375em] w-4/5 rounded" />
      </div>
      {withMeta && (
        <div className="mt-0.5">
          <Skeleton className="h-3.5 w-3/5 rounded" />
        </div>
      )}
    </div>
  )
}

/** Grid card truyện đang tải — khớp layout SeriesCardTile. */
export function SeriesGridSkeleton({
  count = 8,
  className,
  withMeta = false,
}: {
  count?: number
  className?: string
  withMeta?: boolean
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
        <SeriesCardTileSkeleton key={i} withMeta={withMeta} />
      ))}
    </div>
  )
}

/**
 * Rail vuốt ngang đang tải — khớp SeriesCardRail: mobile là rail 168/180px,
 * từ lg trở lên là grid 5 cột.
 */
export function SeriesRailSkeleton({
  count = 5,
  withMeta = false,
}: {
  count?: number
  withMeta?: boolean
}) {
  return (
    <div
      className={cn(
        'flex gap-4 overflow-hidden pb-1',
        'max-lg:-mx-4 max-lg:px-4',
        'lg:grid lg:grid-cols-5 lg:pb-0 lg:mx-0 lg:px-0'
      )}
      aria-busy="true"
      aria-label="Đang tải danh sách truyện"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="w-[42vw] max-w-[168px] shrink-0 sm:w-[36vw] sm:max-w-[180px] lg:w-auto lg:max-w-none lg:shrink"
        >
          <SeriesCardTileSkeleton withMeta={withMeta} />
        </div>
      ))}
    </div>
  )
}

/**
 * Rail thẻ hẹp — khớp wrapper `w-[148px] sm:w-[168px] p-1` dùng chung bởi
 * ContinueReadingSection, FollowingSection và FeaturedEditorialSection.
 *
 * - `tile`: tiêu đề + hàng meta (sao/lượt) — như SeriesCardTile
 * - `progress`: tiêu đề + tên chương + "n/m chương" — như ContinueCard
 */
export function NarrowRailSkeleton({
  count = 5,
  variant = 'tile',
}: {
  count?: number
  variant?: 'tile' | 'progress'
}) {
  return (
    <div
      className="flex gap-4 overflow-hidden py-2 pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 lg:px-1"
      aria-busy="true"
      aria-label="Đang tải danh sách truyện"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="w-[148px] shrink-0 p-1 sm:w-[168px]">
          <div className="rounded-xl bg-foreground/[0.03] p-1 ring-1 ring-border/40">
            <Skeleton className="aspect-[3/4] w-full rounded-[calc(var(--radius-xl)-0.25rem)]" />
          </div>
          <div className="mt-2 text-sm">
            <Skeleton className="h-[1.375em] w-4/5 rounded" />
          </div>
          {variant === 'tile' ? (
            <div className="mt-0.5">
              <Skeleton className="h-3.5 w-3/5 rounded" />
            </div>
          ) : (
            <>
              <div className="mt-0.5 text-[11px]">
                <Skeleton className="h-[1.375em] w-3/5 rounded" />
              </div>
              <div className="mt-0.5 text-[10px]">
                <Skeleton className="h-[1.375em] w-2/5 rounded" />
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  )
}

/**
 * Tiêu đề section đang tải — khớp SectionHeading:
 * h2 `text-xl sm:text-2xl` + description tuỳ chọn + pill "Xem tất cả" bên phải.
 */
export function SectionHeadingSkeleton({
  withDescription = false,
  withLink = true,
}: {
  withDescription?: boolean
  withLink?: boolean
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0 flex-1">
        <div className="text-xl sm:text-2xl">
          <Skeleton className="h-[1.2em] w-48 rounded-lg" />
        </div>
        {withDescription && (
          <div className="mt-1.5 text-sm">
            <Skeleton className="h-[1.625em] w-72 max-w-full rounded" />
          </div>
        )}
      </div>
      {withLink && <Skeleton className="h-[1.875rem] w-28 shrink-0 rounded-full" />}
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

/** Thẻ tiến độ đọc — khớp ProgressCard trong Thư viện › Đang đọc / Đã đọc hết. */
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
            {/* Nhãn giờ là "12/48 chương · 25%", rộng hơn con số % đơn thuần. */}
            <Skeleton className="mt-1 ml-auto h-3 w-28" />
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
