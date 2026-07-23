'use client'

import { useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Compass } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { RevealSection } from '@/components/react-bits'
import { EditorialHotSection } from '@/components/series/editorial-hot-section'
import { FeaturedStage } from '@/components/series/featured-stage'
import { FollowingSection, HOME_FOLLOWING_LIMIT } from '@/components/series/following-section'
import { FormatGateway } from '@/components/series/format-gateway'
import { RankingMobileStrip, RankingSidebar } from '@/components/series/ranking-sidebar'
import { UpcomingSection } from '@/components/series/upcoming-section'
import { TrendingInfiniteSection } from '@/components/series/trending-infinite-section'
import { Skeleton, SeriesGridSkeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { CONTENT_SHELL } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { useIsAuthenticated } from '@/stores/auth-store'

export default function HomePage() {
  const isAuth = useIsAuthenticated()
  const homeQuery = useQuery({
    queryKey: ['home'],
    queryFn: () => appApi.home(),
  })

  const followingQuery = useQuery({
    queryKey: ['following', 'home', HOME_FOLLOWING_LIMIT],
    queryFn: () => appApi.listFollowing(1, HOME_FOLLOWING_LIMIT),
    enabled: isAuth,
  })

  const { data, isLoading, isError, refetch, isRefetching } = homeQuery

  const bannersQuery = useQuery({
    queryKey: ['banners', 'home_hero'],
    queryFn: () => appApi.listBanners({ position: 'home_hero', platform: 'web' }),
  })

  const bannerItems = bannersQuery.data ?? []
  const featuredItems = data?.blocks.find((b) => b.id === 'featured')?.items ?? []
  const trendingItems = data?.blocks.find((b) => b.id === 'trending')?.items ?? []
  const recentItems = data?.blocks.find((b) => b.id === 'recent')?.items ?? []
  const upcomingItems = data?.blocks.find((b) => b.id === 'upcoming')?.items ?? []

  const showStageSkeleton = bannersQuery.isLoading && isLoading
  const showStage =
    !showStageSkeleton && (bannerItems.length > 0 || featuredItems.length > 0)
  const hasContent = (data?.blocks ?? []).some((b) => b.items.length > 0)
  const showLibraryCta = !isAuth

  const hotFeaturedQuery = useQuery({
    queryKey: ['rankings', 'favorites', 10],
    queryFn: () => appApi.rankings('favorites', 10),
    enabled: !isLoading && hasContent && trendingItems.length === 0,
  })

  const hotItems =
    trendingItems.length > 0 ? trendingItems : (hotFeaturedQuery.data?.items ?? [])
  const hotLoading = trendingItems.length === 0 && hotFeaturedQuery.isLoading

  return (
    <PageTransition className={cn(CONTENT_SHELL, 'space-y-12 py-8 sm:py-10')}>
      {showStageSkeleton && (
        <div className="space-y-4">
          <Skeleton className="hidden h-[400px] w-full rounded-2xl lg:block xl:h-[420px]" />
          <Skeleton className="aspect-[16/10] w-full rounded-2xl lg:hidden" />
          <Skeleton className="h-8 w-48 rounded-lg" />
        </div>
      )}

      {showStage && (
        <RevealSection className="w-full" aria-label="Truyện nổi bật">
          <FeaturedStage banners={bannerItems} featured={featuredItems} />
        </RevealSection>
      )}

      {!isLoading && hasContent && <FormatGateway />}

      {isLoading && !showStageSkeleton && !showStage && (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0 space-y-10">
            <SeriesGridSkeleton count={6} />
          </div>
          <Skeleton className="hidden h-80 rounded-2xl lg:block" />
        </div>
      )}

      {isError && (
        <ErrorState
          title="Không tải được trang chủ"
          onRetry={() => refetch()}
          retrying={isRefetching}
        />
      )}

      {!isLoading && !isError && !hasContent && (
        <EmptyState
          icon={Compass}
          title="Chưa có nội dung"
          description="Kho truyện đang được cập nhật. Quay lại sau nhé."
          action={{ label: 'Tìm truyện', href: '/tim-kiem' }}
        />
      )}

      {!isLoading && hasContent && (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0 space-y-10">
            {(followingQuery.isLoading || (followingQuery.data?.items.length ?? 0) > 0) &&
              isAuth &&
              (followingQuery.isLoading ? (
                <div className="space-y-5">
                  <Skeleton className="h-8 w-48 rounded-lg" />
                  <div className="flex gap-4 overflow-hidden -mx-4 px-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton
                        key={i}
                        className="aspect-[3/4] w-[148px] shrink-0 rounded-xl sm:w-[168px]"
                      />
                    ))}
                  </div>
                </div>
              ) : followingQuery.data?.items.length ? (
                <FollowingSection items={followingQuery.data.items} />
              ) : null)}

            {(hotLoading || hotItems.length > 0) &&
              (hotLoading ? (
                <div className="space-y-5">
                  <Skeleton className="h-10 w-56 rounded-lg" />
                  <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr] lg:gap-4">
                    <Skeleton className="min-h-[340px] rounded-2xl sm:min-h-[380px]" />
                    <div className="flex flex-col gap-2.5">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-[5.25rem] rounded-xl" />
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <EditorialHotSection items={hotItems} />
              ))}

            <RankingMobileStrip showLibraryCta={showLibraryCta} />

            {upcomingItems.length > 0 && <UpcomingSection items={upcomingItems} />}

            <TrendingInfiniteSection fallbackItems={recentItems} />
          </div>

          <RankingSidebar showLibraryCta={showLibraryCta} className="hidden lg:block" />
        </div>
      )}
    </PageTransition>
  )
}
