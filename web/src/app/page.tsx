'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Compass } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { RevealSection } from '@/components/react-bits'
import { HeroBanner } from '@/components/series/hero-banner'
import { RankingMobileStrip, RankingSidebar } from '@/components/series/ranking-sidebar'
import { RecentUpdatesSection } from '@/components/series/recent-updates-section'
import { TrendingInfiniteSection } from '@/components/series/trending-infinite-section'
import { SeriesCardTile } from '@/components/series/series-card'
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
    queryKey: ['following'],
    queryFn: () => appApi.listFollowing(),
    enabled: isAuth,
  })

  const { data, isLoading, isError, refetch, isRefetching } = homeQuery

  const bannersQuery = useQuery({
    queryKey: ['banners', 'home_hero'],
    queryFn: () => appApi.listBanners({ position: 'home_hero', platform: 'web' }),
  })

  const bannerItems = bannersQuery.data ?? []
  const heroItems = bannerItems.length > 0 ? bannerItems : []
  const showHero = !bannersQuery.isLoading && heroItems.length > 0
  const showHeroSkeleton = bannersQuery.isLoading
  const recentItems = data?.blocks.find((b) => b.id === 'recent')?.items ?? []
  const hasContent = (data?.blocks ?? []).some((b) => b.items.length > 0)
  const showLibraryCta = !isAuth

  const hotFeaturedQuery = useQuery({
    queryKey: ['rankings', 'favorites', 10],
    queryFn: () => appApi.rankings('favorites', 10),
    enabled: !isLoading && hasContent,
  })

  return (
    <PageTransition className={cn(CONTENT_SHELL, 'space-y-10 py-8')}>
      {showHeroSkeleton && (
        <Skeleton className="aspect-[21/9] min-h-[200px] w-full rounded-2xl" />
      )}

      {showHero && (
        <RevealSection className="w-full" aria-label="Banner">
          <HeroBanner items={heroItems} />
        </RevealSection>
      )}

      {isLoading && !showHeroSkeleton && !showHero && (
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
            <RankingMobileStrip showLibraryCta={showLibraryCta} />

            {isAuth && followingQuery.data && followingQuery.data.items.length > 0 && (
              <RevealSection className="space-y-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-lg font-semibold tracking-tight">Đang theo dõi</h2>
                  <Link
                    href="/thu-vien"
                    className="text-xs text-accent transition-colors hover:text-accent-hover"
                  >
                    Thư viện →
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                  {followingQuery.data.items.slice(0, 4).map((item) => (
                    <SeriesCardTile key={item.id} series={item} />
                  ))}
                </div>
              </RevealSection>
            )}

            {(hotFeaturedQuery.isLoading || hotFeaturedQuery.data?.items.length) && (
              hotFeaturedQuery.isLoading ? (
                <div className="space-y-5">
                  <Skeleton className="h-16 w-full max-w-sm rounded-lg" />
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {Array.from({ length: 10 }).map((_, i) => (
                      <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
                    ))}
                  </div>
                </div>
              ) : hotFeaturedQuery.data?.items.length ? (
                <RecentUpdatesSection items={hotFeaturedQuery.data.items} />
              ) : null
            )}

            <TrendingInfiniteSection fallbackItems={recentItems} />
          </div>

          <RankingSidebar showLibraryCta={showLibraryCta} className="hidden lg:block" />
        </div>
      )}
    </PageTransition>
  )
}
