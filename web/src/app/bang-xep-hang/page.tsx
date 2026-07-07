'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { Trophy } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { SeriesCardTile } from '@/components/series/series-card'
import { CoverImage } from '@/components/ui/cover-image'
import { Skeleton, SeriesGridSkeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { BlurText, RevealSection } from '@/components/react-bits'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { CONTENT_SHELL } from '@/lib/layout'
import type { RankingType, SeriesCard } from '@/lib/api/types'
import { btnTabActive } from '@/lib/button-styles'
import { cn } from '@/lib/utils'

const TABS: { id: RankingType; label: string }[] = [
  { id: 'views', label: 'Xem nhiều' },
  { id: 'rating', label: 'Đánh giá cao' },
  { id: 'new', label: 'Mới cập nhật' },
]

/** Podium top 3 — hạng 1 ở giữa, to hơn; hạng 2-3 hai bên. */
function Podium({ items }: { items: SeriesCard[] }) {
  const [first, second, third] = items
  if (!first) return null

  const slots = [
    { item: second, rank: 2, size: 'w-24 sm:w-28', tone: 'text-foreground/60' },
    { item: first, rank: 1, size: 'w-32 sm:w-40', tone: 'text-accent' },
    { item: third, rank: 3, size: 'w-24 sm:w-28', tone: 'text-foreground/60' },
  ]

  return (
    <div className="flex items-end justify-center gap-4 sm:gap-8">
      {slots.map(({ item, rank, size, tone }) =>
        item ? (
          <Link
            key={item.id}
            href={`/truyen/${item.slug}`}
            className={cn('group flex flex-col items-center', size)}
          >
            <span
              className={cn(
                'font-mono text-3xl font-bold tabular-nums leading-none sm:text-4xl',
                tone
              )}
            >
              {rank}
            </span>
            <div
              className={cn(
                'mt-3 w-full rounded-xl bg-foreground/[0.03] p-1 ring-1 ring-border/40 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:ring-accent/30',
                rank === 1 && 'shadow-accent ring-accent/25'
              )}
            >
              <div className="relative aspect-[3/4] overflow-hidden rounded-[calc(var(--radius-xl)-0.25rem)]">
                <CoverImage
                  src={item.thumbnailUrl}
                  alt={item.titleVn}
                  fill
                  sizes="160px"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  priority={rank === 1}
                />
              </div>
            </div>
            <p className="mt-2 w-full truncate text-center text-sm font-medium group-hover:text-accent">
              {item.titleVn}
            </p>
          </Link>
        ) : (
          <span key={rank} className={size} aria-hidden />
        )
      )}
    </div>
  )
}

function parseRankingType(value: string | null): RankingType {
  if (value === 'views' || value === 'rating' || value === 'new') return value
  return 'views'
}

export default function RankingsPage() {
  const searchParams = useSearchParams()
  const [type, setType] = useState<RankingType>(() => parseRankingType(searchParams.get('type')))

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['rankings', type],
    queryFn: () => appApi.rankings(type, 30),
  })

  const items = data?.items ?? []
  const rest = items.slice(3)

  return (
    <PageTransition className={cn(CONTENT_SHELL, 'py-6')}>
      <BlurText
        as="p"
        text="Bảng xếp hạng"
        className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent"
        delay={45}
        animationFrom={{ filter: 'blur(6px)', opacity: 0, y: -10 }}
        animationTo={[
          { filter: 'blur(2px)', opacity: 0.7, y: 2 },
          { filter: 'blur(0px)', opacity: 1, y: 0 },
        ]}
        stepDuration={0.24}
      />
      <BlurText
        as="h1"
        text="Top truyện DVERSE"
        className="mt-2 text-2xl font-bold tracking-tight"
        delay={65}
        animationFrom={{ filter: 'blur(8px)', opacity: 0, y: -14 }}
        animationTo={[
          { filter: 'blur(3px)', opacity: 0.65, y: 3 },
          { filter: 'blur(0px)', opacity: 1, y: 0 },
        ]}
        stepDuration={0.28}
      />
      <BlurText
        as="p"
        text="Theo lượt xem, đánh giá và cập nhật mới."
        className="mt-1 text-sm text-muted"
        delay={35}
        direction="bottom"
        animationFrom={{ filter: 'blur(6px)', opacity: 0, y: 12 }}
        animationTo={[
          { filter: 'blur(2px)', opacity: 0.7, y: 2 },
          { filter: 'blur(0px)', opacity: 1, y: 0 },
        ]}
        stepDuration={0.26}
      />

      <div className="mt-6 flex gap-2" role="tablist" aria-label="Loại xếp hạng">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={type === t.id}
            onClick={() => setType(t.id)}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]',
              type === t.id
                ? btnTabActive
                : 'bg-card text-muted ring-1 ring-border hover:text-foreground'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="mt-10 space-y-10">
          <div className="flex items-end justify-center gap-4 sm:gap-8">
            <Skeleton className="aspect-[3/4] w-24 rounded-xl sm:w-28" />
            <Skeleton className="aspect-[3/4] w-32 rounded-xl sm:w-40" />
            <Skeleton className="aspect-[3/4] w-24 rounded-xl sm:w-28" />
          </div>
          <SeriesGridSkeleton count={8} />
        </div>
      )}

      {isError && (
        <ErrorState
          className="mt-10"
          title="Không tải được bảng xếp hạng"
          onRetry={() => refetch()}
          retrying={isRefetching}
        />
      )}

      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          icon={Trophy}
          title="Chưa có dữ liệu xếp hạng"
          description="Bảng xếp hạng sẽ xuất hiện khi có đủ dữ liệu lượt đọc."
          action={{ label: 'Khám phá truyện', href: '/tim-kiem' }}
          className="mt-10"
        />
      )}

      {!isLoading && items.length > 0 && (
        <>
          <RevealSection className="mt-10">
            <Podium items={items.slice(0, 3)} />
          </RevealSection>

          {rest.length > 0 && (
            <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {rest.map((item, i) => (
                <div key={item.id} className="relative">
                  <span className="absolute -left-1 -top-1 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-card font-mono text-xs font-bold tabular-nums text-muted shadow-soft ring-1 ring-border">
                    {i + 4}
                  </span>
                  <SeriesCardTile series={item} />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <p className="mt-10 text-center text-sm text-muted">
        <Link href="/tim-kiem" className="text-accent transition-colors hover:text-accent-hover">
          Xem tất cả truyện →
        </Link>
      </p>
    </PageTransition>
  )
}
