import { CONTENT_SHELL } from '@/lib/layout'
import { Skeleton, SeriesGridSkeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export default function RootLoading() {
  return (
    <div className={cn(CONTENT_SHELL, 'space-y-8 py-8')}>
      <div className="space-y-3">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="aspect-[21/9] min-h-[160px] w-full rounded-2xl" />
      <SeriesGridSkeleton count={8} />
    </div>
  )
}
