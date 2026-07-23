'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Eye, TrendingUp } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { CoverImage } from '@/components/ui/cover-image'
import { Skeleton } from '@/components/ui/skeleton'
import { resolveSeriesRating, StarRating } from '@/components/ui/star-rating'
import { LibrarySidebarCta } from '@/components/series/recent-updates-section'
import { cn, formatViewCount } from '@/lib/utils'
import type { RankingPeriod, SeriesCard } from '@/lib/api/types'

const PERIOD_TABS: { id: RankingPeriod; label: string }[] = [
  { id: 'week', label: 'Tuần' },
  { id: 'month', label: 'Tháng' },
  { id: 'all', label: 'Tất cả' },
]

const LIMIT = 10

function rankColor(rank: number) {
  if (rank === 1) return 'text-warm'
  if (rank <= 3) return 'text-foreground/80'
  return 'text-muted/60'
}

function PodiumCard({
  item,
  rank,
  tier = 'side',
}: {
  item: SeriesCard
  rank: number
  tier?: 'center' | 'side'
}) {
  const isCenter = tier === 'center'
  const rating = resolveSeriesRating(item)
  const medal =
    rank === 1
      ? 'bg-[linear-gradient(135deg,#e8c547,#c9a227)] text-[#1c1b19]'
      : rank === 2
        ? 'bg-[linear-gradient(135deg,#d4d4d4,#9ca3af)] text-[#1c1b19]'
        : 'bg-[linear-gradient(135deg,#d4a574,#a67c52)] text-[#1c1b19]'

  return (
    <Link
      href={`/truyen/${item.slug}`}
      className="group flex h-full min-w-0 flex-col items-center transition-transform duration-300 active:scale-[0.98]"
    >
      {/* Hạng + ảnh: đẩy xuống đáy vùng trên — ảnh giữa cao hơn tự nhiên, không cần cân với meta */}
      <div className="flex w-full flex-1 flex-col items-center justify-end">
        <span
          className={cn(
            'mx-auto mb-2 flex shrink-0 items-center justify-center rounded-full font-mono font-bold tabular-nums shadow-soft',
            isCenter ? 'h-8 w-8 text-xs' : 'h-6 w-6 text-[10px]',
            medal
          )}
        >
          {rank}
        </span>

        <div
          className={cn(
            'relative aspect-[3/4] w-full overflow-hidden rounded-xl ring-1 transition-all duration-300 group-hover:ring-accent/30',
            rank === 1 ? 'ring-warm/35 shadow-soft' : 'ring-border/40'
          )}
        >
          <CoverImage
            src={item.thumbnailUrl}
            alt={item.titleVn}
            fill
            sizes={isCenter ? '140px' : '90px'}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
      </div>

      {/* Title / rate / views: cùng baseline giữa 3 cột */}
      <div className="w-full shrink-0 px-0.5 pt-2">
        <p className="line-clamp-2 h-[2lh] text-center text-[10px] font-semibold leading-snug tracking-tight text-pretty transition-colors group-hover:text-accent">
          {item.titleVn}
        </p>
        <div className="mt-1 flex flex-col items-center gap-0.5">
          <StarRating rating={rating} ratingCount={item.ratingCount} size="xs" showValue />
          <span className="inline-flex h-3.5 items-center gap-1 whitespace-nowrap font-mono text-[9px] tabular-nums text-muted">
            {item.viewCount != null ? (
              <>
                <Eye className="h-2.5 w-2.5 shrink-0" strokeWidth={1.5} aria-hidden />
                {formatViewCount(item.viewCount)}
              </>
            ) : null}
          </span>
        </div>
      </div>
    </Link>
  )
}

function RankingPodium({ items }: { items: SeriesCard[] }) {
  const [first, second, third] = items
  if (!first) return null

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)] items-stretch gap-x-2">
      <div className="flex min-h-0 min-w-0 flex-col">
        {second ? <PodiumCard item={second} rank={2} tier="side" /> : null}
      </div>
      <div className="flex min-h-0 min-w-0 flex-col">
        <PodiumCard item={first} rank={1} tier="center" />
      </div>
      <div className="flex min-h-0 min-w-0 flex-col">
        {third ? <PodiumCard item={third} rank={3} tier="side" /> : null}
      </div>
    </div>
  )
}

function RankingListItem({ item, rank }: { item: SeriesCard; rank: number }) {
  const rating = resolveSeriesRating(item)

  return (
    <li>
      <Link
        href={`/truyen/${item.slug}`}
        className="group flex items-center gap-3 py-2.5 transition-colors"
      >
        <span
          className={cn(
            'w-6 shrink-0 font-mono text-lg font-bold tabular-nums leading-none',
            rankColor(rank)
          )}
        >
          {rank}
        </span>
        <span className="relative h-12 w-9 shrink-0 overflow-hidden rounded-md ring-1 ring-border/40">
          <CoverImage
            src={item.thumbnailUrl}
            alt={item.titleVn}
            fill
            sizes="36px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium group-hover:text-accent">
            {item.titleVn}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <StarRating rating={rating} ratingCount={item.ratingCount} size="xs" />
            {item.viewCount != null && (
              <span className="font-mono text-[11px] tabular-nums text-muted">
                {formatViewCount(item.viewCount)} lượt xem
              </span>
            )}
          </span>
        </span>
      </Link>
    </li>
  )
}

type RankingViewsCoreProps = {
  period: RankingPeriod
  onPeriodChange: (period: RankingPeriod) => void
  items: SeriesCard[]
  loading?: boolean
  allHref: string
}

function RankingViewsCore({
  period,
  onPeriodChange,
  items,
  loading,
  allHref,
}: RankingViewsCoreProps) {
  const podiumItems = items.slice(0, 3)
  const listItems = items.slice(3, LIMIT)

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <TrendingUp className="h-4 w-4 text-accent" strokeWidth={1.5} />
          Xem nhiều
        </h2>
        <Link
          href={allHref}
          className="shrink-0 text-xs text-accent transition-colors hover:text-accent-hover"
        >
          Tất cả →
        </Link>
      </div>

      <div
        className="mt-3 flex gap-1 rounded-lg bg-foreground/[0.04] p-1 ring-1 ring-border/40"
        role="tablist"
        aria-label="Lọc xem nhiều theo thời gian"
      >
        {PERIOD_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={period === tab.id}
            onClick={() => onPeriodChange(tab.id)}
            className={cn(
              'flex-1 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors',
              period === tab.id
                ? 'bg-card text-foreground shadow-soft ring-1 ring-border/50'
                : 'text-muted hover:text-foreground'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-4 space-y-3">
          <div className="flex items-end gap-2">
            <Skeleton className="aspect-[3/4] w-[30%] rounded-xl" />
            <Skeleton className="aspect-[3/4] w-[40%] rounded-xl" />
            <Skeleton className="aspect-[3/4] w-[30%] rounded-xl" />
          </div>
          <div className="space-y-2 pt-1">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>
      ) : (
        <>
          {podiumItems.length > 0 && (
            <div className="mt-4">
              <RankingPodium items={podiumItems} />
            </div>
          )}

          {listItems.length > 0 && (
            <ol className="mt-3 flex flex-col divide-y divide-border/40 border-t border-border/40 pt-1">
              {listItems.map((item, i) => (
                <RankingListItem key={item.id} item={item} rank={i + 4} />
              ))}
            </ol>
          )}
        </>
      )}
    </>
  )
}

function useRankingViews(limit = LIMIT) {
  const [period, setPeriod] = useState<RankingPeriod>('week')

  const query = useQuery({
    queryKey: ['rankings', 'views', limit, period],
    queryFn: () => appApi.rankings('views', limit, 0, period),
  })

  const allHref =
    period === 'all'
      ? '/bang-xep-hang?type=views'
      : `/bang-xep-hang?type=views&period=${period}`

  return {
    period,
    setPeriod,
    items: query.data?.items ?? [],
    loading: query.isLoading,
    allHref,
  }
}

type RankingSidebarProps = {
  showLibraryCta?: boolean
  className?: string
}

export function RankingSidebar({ showLibraryCta, className }: RankingSidebarProps) {
  const { period, setPeriod, items, loading, allHref } = useRankingViews()

  if (!loading && items.length === 0 && !showLibraryCta) return null

  return (
    <aside
      className={cn(
        'sticky top-[calc(var(--header-height)+1.25rem)] self-start space-y-4',
        className
      )}
      aria-label="Sidebar trang chủ"
    >
      {(loading || items.length > 0) && (
        <div className="rounded-2xl bg-foreground/[0.03] p-1.5 ring-1 ring-border/40">
          <div className="flex flex-col rounded-[calc(var(--radius-2xl)-0.375rem)] bg-card/70 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <RankingViewsCore
              period={period}
              onPeriodChange={setPeriod}
              items={items}
              loading={loading}
              allHref={allHref}
            />
          </div>
        </div>
      )}

      {showLibraryCta && <LibrarySidebarCta />}
    </aside>
  )
}

/** Compact ranking for mobile — podium + list */
export function RankingMobileStrip({ showLibraryCta }: { showLibraryCta?: boolean }) {
  const { period, setPeriod, items, loading, allHref } = useRankingViews()

  if (!loading && items.length === 0 && !showLibraryCta) return null

  return (
    <div className="space-y-4 lg:hidden">
      {(loading || items.length > 0) && (
        <div className="rounded-2xl bg-foreground/[0.03] p-1.5 ring-1 ring-border/40">
          <div className="flex flex-col rounded-[calc(var(--radius-2xl)-0.375rem)] bg-card/70 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <RankingViewsCore
              period={period}
              onPeriodChange={setPeriod}
              items={items}
              loading={loading}
              allHref={allHref}
            />
          </div>
        </div>
      )}
      {showLibraryCta && <LibrarySidebarCta />}
    </div>
  )
}
