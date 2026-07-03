'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { appApi } from '@/lib/api/app'
import { ContentBlockSection } from '@/components/series/content-block-section'
import { HeroBanner } from '@/components/series/hero-banner'
import { SeriesCardTile } from '@/components/series/series-card'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { useIsAuthenticated } from '@/stores/auth-store'

export default function HomePage() {
  const isAuth = useIsAuthenticated()
  const { data, isLoading } = useQuery({
    queryKey: ['home'],
    queryFn: () => appApi.home(),
  })

  const followingQuery = useQuery({
    queryKey: ['following'],
    queryFn: () => appApi.listFollowing(),
    enabled: isAuth,
  })

  const featuredItems = data?.blocks[0]?.items ?? []

  return (
    <PageTransition className="mx-auto w-full max-w-6xl space-y-10 px-4 py-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Khám phá <span className="text-accent">DVERSE</span>
        </h1>
        <p className="text-muted">Truyện tranh, webtoon và tiểu thuyết — cập nhật mỗi ngày.</p>
        <Link href="/bang-xep-hang" className="inline-block text-sm text-accent hover:underline">
          Xem bảng xếp hạng →
        </Link>
      </section>

      {!isLoading && featuredItems.length > 0 && <HeroBanner items={featuredItems} />}

      {isAuth && followingQuery.data && followingQuery.data.items.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Đang theo dõi</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {followingQuery.data.items.slice(0, 6).map((item) => (
              <SeriesCardTile key={item.id} series={item} />
            ))}
          </div>
        </section>
      )}

      {isLoading && (
        <div className="space-y-8">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="space-y-4">
              <div className="h-6 w-32 animate-pulse rounded bg-card" />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-6">
                {Array.from({ length: 6 }).map((_, j) => (
                  <div key={j} className="aspect-[3/4] animate-pulse rounded-lg bg-card" />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {data?.blocks.map((block) => (
        <ContentBlockSection key={block.id} block={block} />
      ))}
    </PageTransition>
  )
}
