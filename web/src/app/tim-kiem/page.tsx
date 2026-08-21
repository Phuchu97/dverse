import { Suspense } from 'react'
import type { Metadata } from 'next'
import { SearchView } from '@/components/search/search-view'
import { Skeleton, SeriesGridSkeleton } from '@/components/ui/skeleton'
import { CONTENT_SHELL } from '@/lib/layout'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Tìm kiếm' }

type Props = {
  searchParams: Promise<{ q?: string; format?: string; genreId?: string; status?: string }>
}

/** Khớp SearchView: cùng padding, cùng grid 5 cột từ lg, card có hàng meta. */
function SearchFallback() {
  return (
    <div className={cn(CONTENT_SHELL, 'py-6')}>
      <Skeleton className="mb-6 h-12 w-full rounded-xl" />
      <div className="flex min-h-[28rem] flex-1 flex-col sm:min-h-[32rem]">
        <SeriesGridSkeleton count={10} className="lg:grid-cols-5" withMeta />
      </div>
    </div>
  )
}

export default async function SearchPage({ searchParams }: Props) {
  const { q, format, genreId, status } = await searchParams
  return (
    <Suspense fallback={<SearchFallback />}>
      <SearchView
        initialQuery={q ?? ''}
        initialFormat={format ?? ''}
        initialGenreId={genreId ?? ''}
        initialStatus={status ?? ''}
      />
    </Suspense>
  )
}
