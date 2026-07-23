import { CONTENT_SHELL } from '@/lib/layout'
import { Skeleton, SeriesGridSkeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export default function RootLoading() {
  return (
    <div className={cn(CONTENT_SHELL, 'space-y-10 py-8')}>
      <Skeleton className="min-h-[320px] w-full rounded-2xl sm:min-h-[380px]" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="min-h-[8.5rem] rounded-2xl" />
        <Skeleton className="min-h-[8.5rem] rounded-2xl" />
      </div>
      <SeriesGridSkeleton count={8} />
    </div>
  )
}
