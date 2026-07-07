'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { TrendingUp } from 'lucide-react'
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

const LIMIT = 5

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
            rank === 1 ? 'text-warm' : rank <= 3 ? 'text-foreground/70' : 'text-muted/50'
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
        <ol className="mt-3 space-y-3">
          {Array.from({ length: LIMIT }).map((_, i) => (
            <li key={i} className="flex items-center gap-3">
              <Skeleton className="h-5 w-5 rounded" />
              <Skeleton className="h-12 w-9 shrink-0 rounded-md" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3 w-24" />
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <ol className="mt-3 flex flex-col divide-y divide-border/40">
          {items.slice(0, LIMIT).map((item, i) => (
            <RankingListItem key={item.id} item={item} rank={i + 1} />
          ))}
        </ol>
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

/** Compact ranking for mobile — cùng layout tab + list với sidebar */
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
