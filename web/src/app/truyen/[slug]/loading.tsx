import { CONTENT_SHELL } from '@/lib/layout'
import { Skeleton, SeriesHeroSkeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export default function SeriesLoading() {
  return (
    <div className={cn(CONTENT_SHELL, 'space-y-8 py-6')}>
      <SeriesHeroSkeleton />
      <div className="space-y-3">
        <Skeleton className="h-6 w-40" />
        <div className="space-y-px overflow-hidden rounded-xl">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-none first:rounded-t-xl last:rounded-b-xl" />
          ))}
        </div>
      </div>
    </div>
  )
}
