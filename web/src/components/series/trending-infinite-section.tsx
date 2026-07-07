'use client'

import { useEffect, useRef } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { RevealSection } from '@/components/react-bits'
import { SeriesCardTile } from '@/components/series/series-card'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/skeleton'
import type { SeriesCard } from '@/lib/api/types'

const PAGE_SIZE = 12

type TrendingInfiniteSectionProps = {
  /** Fallback từ home block recent khi API new lỗi */
  fallbackItems?: SeriesCard[]
}

export function TrendingInfiniteSection({ fallbackItems = [] }: TrendingInfiniteSectionProps) {
  const sentinelRef = useRef<HTMLDivElement>(null)

  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage, refetch, isRefetching } =
    useInfiniteQuery({
      queryKey: ['recent', 'newest'],
      queryFn: ({ pageParam = 0 }) => appApi.rankings('new', PAGE_SIZE, pageParam),
      initialPageParam: 0,
      getNextPageParam: (lastPage, allPages) => {
        const loaded = allPages.reduce((sum, p) => sum + p.items.length, 0)
        const total = lastPage.total ?? loaded
        return loaded < total ? loaded : undefined
      },
      retry: 1,
    })

  const items: SeriesCard[] = data?.pages.flatMap((p) => p.items) ?? []
  const displayItems = items.length > 0 ? items : isError ? fallbackItems : items
  const usingFallback = isError && items.length === 0 && fallbackItems.length > 0

  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !hasNextPage || usingFallback) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      { rootMargin: '240px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, usingFallback])

  if (!isLoading && displayItems.length === 0 && !isError) return null

  return (
    <RevealSection className="space-y-5">
      <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
        <Sparkles
          className="h-[1.125rem] w-[1.125rem] fill-accent-bright/30 text-accent-bright sm:h-5 sm:w-5"
          strokeWidth={2}
        />
        <span className="text-accent-bright">Mới cập nhật</span>
      </h2>

      {isLoading && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
          ))}
        </div>
      )}

      {isError && !usingFallback && (
        <ErrorState
          title="Không tải được danh sách mới cập nhật"
          onRetry={() => refetch()}
          retrying={isRefetching}
        />
      )}

      {displayItems.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {displayItems.map((item, i) => (
            <SeriesCardTile
              key={item.id}
              series={item}
              priority={i < 5}
              blockId="trending"
            />
          ))}
        </div>
      )}

      {!usingFallback && (
        <>
          <div ref={sentinelRef} className="h-1" aria-hidden />

          {isFetchingNextPage && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
              ))}
            </div>
          )}

          {!hasNextPage && items.length > 0 && (
            <p className="pt-2 text-center text-xs text-muted">Đã hiển thị tất cả truyện mới cập nhật</p>
          )}
        </>
      )}
    </RevealSection>
  )
}
