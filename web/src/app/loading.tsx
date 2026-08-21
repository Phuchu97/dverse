import { CONTENT_SHELL } from '@/lib/layout'
import { SeriesRailSkeleton, Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

/**
 * Loading của route `/` — chỉ hiện trong lúc RSC navigate, trước khi HomePage
 * mount và tự dựng HomeSkeleton. Phải khớp above-the-fold của trang chủ
 * (`space-y-12 py-8 sm:py-10` + khung hero `aspect-[21/9] min-h-[200px]`), nếu
 * không hero sẽ nhảy khi đổi sang skeleton của trang.
 */
export default function RootLoading() {
  return (
    <div className={cn(CONTENT_SHELL, 'space-y-12 py-8 sm:py-10')}>
      <Skeleton className="aspect-[21/9] min-h-[200px] w-full rounded-2xl sm:min-h-[240px] md:min-h-[280px]" />
      <SeriesRailSkeleton count={5} withMeta />
    </div>
  )
}
