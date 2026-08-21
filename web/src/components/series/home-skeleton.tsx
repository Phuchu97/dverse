import {
  NarrowRailSkeleton,
  SectionHeadingSkeleton,
  SeriesCardTileSkeleton,
  SeriesRailSkeleton,
  Skeleton,
} from '@/components/ui/skeleton'

/**
 * Skeleton trang chủ — mirror đúng thứ tự, số lượng và chiều cao các section
 * thật trong app/page.tsx, để khi dữ liệu về thì nó điền vào đúng khung thay vì
 * đội layout lên (và kéo footer nhảy theo).
 *
 * Đổi thứ tự / số card ở trang chủ thì phải đổi ở đây cùng lúc.
 */

/** Khối "Đang hot" — spotlight lớn + 4 hàng danh sách (EditorialHotSection). */
function HotSectionSkeleton() {
  return (
    <div className="space-y-5">
      <SectionHeadingSkeleton withDescription />
      <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr] lg:gap-4 lg:items-stretch">
        <Skeleton className="min-h-[340px] rounded-2xl sm:min-h-[380px] lg:min-h-full" />
        <div className="flex flex-col gap-2.5 lg:justify-between">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl bg-card/60 p-2 ring-1 ring-border/40 sm:gap-3.5 sm:p-2.5"
            >
              <Skeleton className="h-[4.5rem] w-[3.25rem] shrink-0 rounded-lg sm:h-[5rem] sm:w-[3.75rem]" />
              <div className="min-w-0 flex-1">
                <div className="text-sm">
                  <Skeleton className="h-[1.375em] w-4/5 rounded" />
                </div>
                <div className="mt-0.5 text-[11px]">
                  <Skeleton className="h-[1.375em] w-2/5 rounded" />
                </div>
                <div className="mt-1">
                  <Skeleton className="h-3.5 w-3/5 rounded" />
                </div>
              </div>
              <Skeleton className="hidden h-[1.875rem] w-16 shrink-0 rounded-md sm:block" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Một block trong FormatCatalogSection: header 44px (logo + nhãn + tiêu đề) + rail. */
function FormatBlockSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
          <div className="min-w-0">
            <div className="text-[10px]">
              <Skeleton className="h-[1.375em] w-20 rounded" />
            </div>
            <div className="text-lg sm:text-xl">
              <Skeleton className="mt-1 h-[1.2em] w-40 rounded-lg" />
            </div>
          </div>
        </div>
        <Skeleton className="h-[1.875rem] w-28 shrink-0 rounded-full" />
      </div>
      <SeriesRailSkeleton count={5} withMeta />
    </div>
  )
}

/** Card "Sắp ra mắt" — vỏ bọc kép + heading + rail 5 cột (UpcomingSection). */
function UpcomingSectionSkeleton() {
  return (
    <div className="rounded-[1.75rem] bg-foreground/[0.025] p-1.5 ring-1 ring-border/35 sm:p-2">
      <div className="rounded-[calc(1.75rem-0.375rem)] bg-accent/[0.06] p-5 ring-1 ring-accent/10 sm:p-6 dark:bg-accent/[0.08]">
        <SectionHeadingSkeleton withDescription />
        <div
          className={
            'mt-5 flex gap-4 overflow-hidden pb-1 max-lg:-mx-1 max-lg:px-1 ' +
            'lg:grid lg:grid-cols-5 lg:pb-0 lg:mx-0 lg:px-0'
          }
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="w-[42vw] max-w-[168px] shrink-0 sm:w-[36vw] sm:max-w-[180px] lg:w-auto lg:max-w-none"
            >
              <Skeleton className="aspect-[3/4] w-full rounded-xl" />
              {/* p.mt-2.5 line-clamp-2 text-sm → chừa đúng 2 dòng */}
              <div className="mt-2.5 px-0.5 text-sm">
                <Skeleton className="h-[2.75em] w-full rounded" />
              </div>
              <div className="mt-0.5 px-0.5 text-[11px]">
                <Skeleton className="h-[1.375em] w-2/5 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Khối ranking dạng thẻ — dùng cho RankingMobileStrip và sidebar desktop. */
function RankingBlockSkeleton() {
  return (
    <div className="rounded-2xl bg-foreground/[0.03] p-1.5 ring-1 ring-border/40">
      <div className="flex flex-col rounded-[calc(var(--radius-2xl)-0.375rem)] bg-card/70 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-5 w-28 rounded" />
          <Skeleton className="h-4 w-16 rounded" />
        </div>
        <Skeleton className="mt-3 h-[2.125rem] w-full rounded-lg" />
        <div className="mt-4 space-y-3">
          <div className="flex items-end gap-2">
            <Skeleton className="aspect-[3/4] w-[30%] rounded-xl" />
            <Skeleton className="aspect-[3/4] w-[40%] rounded-xl" />
            <Skeleton className="aspect-[3/4] w-[30%] rounded-xl" />
          </div>
          <div className="space-y-2 pt-1">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  )
}

export function HomeSkeleton({ isAuth }: { isAuth: boolean }) {
  return (
    <div
      className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_260px]"
      aria-busy="true"
      aria-label="Đang tải trang chủ"
    >
      <div className="min-w-0 space-y-12">
        {isAuth && (
          <div className="space-y-5">
            <SectionHeadingSkeleton />
            <NarrowRailSkeleton count={5} variant="progress" />
          </div>
        )}

        {isAuth && (
          <div className="space-y-5">
            <SectionHeadingSkeleton />
            <NarrowRailSkeleton count={5} variant="tile" />
          </div>
        )}

        <div className="space-y-6">
          <div className="space-y-5">
            <FormatBlockSkeleton />
            <FormatBlockSkeleton />
          </div>
        </div>

        <HotSectionSkeleton />

        <div className="lg:hidden">
          <RankingBlockSkeleton />
        </div>

        <UpcomingSectionSkeleton />

        <div className="space-y-5">
          <SectionHeadingSkeleton withDescription />
          <NarrowRailSkeleton count={5} variant="tile" />
        </div>

        <div className="space-y-5">
          <SectionHeadingSkeleton withDescription />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <SeriesCardTileSkeleton key={i} withMeta />
            ))}
          </div>
        </div>
      </div>

      <div className="hidden lg:block">
        <div className="sticky top-[calc(var(--header-height)+1.25rem)] self-start">
          <RankingBlockSkeleton />
        </div>
      </div>
    </div>
  )
}
