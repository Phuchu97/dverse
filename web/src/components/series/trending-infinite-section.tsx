'use client'

import { useEffect, useRef } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { RevealSection } from '@/components/react-bits'
import { SectionHeading } from '@/components/series/section-heading'
import { SeriesCardTile } from '@/components/series/series-card'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/skeleton'
import { staggerSections } from '@/lib/gsap/presets'
import type { SeriesCard } from '@/lib/api/types'

const PAGE_SIZE = 12

type TrendingInfiniteSectionProps = {
  /** Fallback từ home block recent khi API new lỗi */
  fallbackItems?: SeriesCard[]
}

export function TrendingInfiniteSection({ fallbackItems = [] }: TrendingInfiniteSectionProps) {
  const sentinelRef = useRef<HTMLDivElement>(null)
  const sectionRef = useRef<HTMLDivElement>(null)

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

  useEffect(() => {
    staggerSections(sectionRef.current)
  }, [displayItems.length])

  if (!isLoading && displayItems.length === 0 && !isError) return null

  return (
    <RevealSection className="space-y-5">
      <SectionHeading
        title="Mới cập nhật"
        description="Chương mới vừa lên — tiếp tục đọc ngay."
        icon={Sparkles}
        iconClassName="fill-accent-bright/30 text-accent-bright"
        titleClassName="text-foreground"
        href="/bang-xep-hang?type=new"
      />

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
        <div ref={sectionRef} className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {displayItems.map((item, i) => (
            <div key={item.id} data-stagger-section>
              <SeriesCardTile
                series={item}
                priority={i < 5}
                blockId="trending"
              />
            </div>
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
