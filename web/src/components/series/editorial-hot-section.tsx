'use client'

import Link from 'next/link'
import { BookOpen, Eye, Flame } from 'lucide-react'
import { RevealSection } from '@/components/react-bits'
import { SectionHeading } from '@/components/series/section-heading'
import { CoverImage } from '@/components/ui/cover-image'
import { resolveSeriesRating, StarRating } from '@/components/ui/star-rating'
import {
  overlayCardBottom,
  overlayTextPrimary,
  overlayTextSecondary,
} from '@/lib/overlays'
import { btnOnDark } from '@/lib/button-styles'
import { cn, formatViewCount } from '@/lib/utils'
import type { SeriesCard } from '@/lib/api/types'

const HOT_LIMIT = 5

type EditorialHotSectionProps = {
  items: SeriesCard[]
}

function HotSpotlightCard({ series }: { series: SeriesCard }) {
  const rating = resolveSeriesRating(series)
  const detailHref = `/truyen/${series.slug}`
  const readHref = series.latestChapter
    ? `/chuong/${series.latestChapter.id}`
    : detailHref

  return (
    <article className="relative min-h-[340px] overflow-hidden rounded-2xl bg-card ring-1 ring-border/40 sm:min-h-[380px] lg:min-h-full">
      <CoverImage
        src={series.bannerUrl ?? series.thumbnailUrl}
        alt={series.titleVn}
        fill
        priority
        className="object-cover object-center"
        sizes="(max-width: 1024px) 100vw, 560px"
      />
      <div className={cn('pointer-events-none absolute inset-0', overlayCardBottom)} />

      {/* TOP 1 ribbon — ref 04 */}
      <span className="absolute left-0 top-4 z-[1] inline-flex items-center gap-1.5 rounded-r-md bg-warm px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white shadow-soft">
        <Flame className="h-3 w-3 fill-white" strokeWidth={0} />
        Top 1 đang hot
      </span>

      <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-6">
        <h3
          className={cn(
            'max-w-md text-balance text-2xl font-bold leading-[1.1] tracking-[-0.025em] sm:text-[1.75rem]',
            overlayTextPrimary
          )}
        >
          {series.titleVn}
        </h3>

        {series.synopsisVn && (
          <p className={cn('mt-2 line-clamp-2 max-w-sm text-sm leading-relaxed', overlayTextSecondary)}>
            {series.synopsisVn}
          </p>
        )}

        <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <StarRating rating={rating} ratingCount={series.ratingCount} size="sm" showValue />
          {series.viewCount != null && (
            <span className={cn('inline-flex items-center gap-1 font-mono text-xs tabular-nums', overlayTextSecondary)}>
              <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
              {formatViewCount(series.viewCount)} lượt xem
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link
            href={detailHref}
            className={cn('inline-flex items-center rounded-lg px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em]', btnOnDark)}
          >
            Đọc ngay
          </Link>
        </div>
      </div>
    </article>
  )
}

function HotListRow({ series, rank }: { series: SeriesCard; rank: number }) {
  const rating = resolveSeriesRating(series)
  const detailHref = `/truyen/${series.slug}`
  const readHref = series.latestChapter
    ? `/chuong/${series.latestChapter.id}`
    : detailHref

  const badgeTone =
    rank === 2
      ? 'bg-warm text-white'
      : rank === 3
        ? 'bg-warm/80 text-white'
        : rank === 4
          ? 'bg-foreground/70 text-background'
          : 'bg-accent text-on-accent'

  return (
    <div className="group flex items-center gap-3 rounded-xl bg-card/60 p-2 ring-1 ring-border/40 transition-all duration-300 hover:ring-accent/25 sm:gap-3.5 sm:p-2.5">
      <Link href={detailHref} className="relative h-[4.5rem] w-[3.25rem] shrink-0 overflow-hidden rounded-lg sm:h-[5rem] sm:w-[3.75rem]">
        <CoverImage
          src={series.thumbnailUrl}
          alt={series.titleVn}
          fill
          sizes="60px"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span
          className={cn(
            'absolute left-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-br-md px-1 font-mono text-[10px] font-bold tabular-nums',
            badgeTone
          )}
        >
          {rank}
        </span>
      </Link>

      <div className="min-w-0 flex-1">
        <Link href={detailHref} className="block truncate text-sm font-semibold tracking-tight hover:text-accent">
          {series.titleVn}
        </Link>
        {series.author && (
          <p className="mt-0.5 truncate text-[11px] text-muted">{series.author}</p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
          <StarRating rating={rating} ratingCount={series.ratingCount} size="xs" showValue />
          {series.viewCount != null && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] tabular-nums text-muted">
              <Eye className="h-3 w-3" strokeWidth={1.5} />
              {formatViewCount(series.viewCount)}
            </span>
          )}
        </div>
      </div>

      <Link
        href={readHref}
        className="hidden shrink-0 items-center gap-1 rounded-md bg-accent px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-on-accent transition-colors hover:bg-accent-hover sm:inline-flex"
      >
        Đọc
        <BookOpen className="h-3 w-3" strokeWidth={1.75} />
      </Link>
    </div>
  )
}

export function EditorialHotSection({ items }: EditorialHotSectionProps) {
  const visible = items.slice(0, HOT_LIMIT)
  if (visible.length === 0) return null

  const spotlight = visible[0]
  const listItems = visible.slice(1)

  return (
    <RevealSection className="space-y-5">
      <SectionHeading
        title="Đang hot"
        description="Những bộ truyện được yêu thích nhất lúc này."
        icon={Flame}
        iconClassName="fill-orange-500/35 text-orange-500"
        titleClassName="text-orange-500"
        href="/bang-xep-hang?type=favorites"
      />

      {/* Ref 04: ~58% spotlight + ~42% vertical list */}
      <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr] lg:gap-4 lg:items-stretch">
        <HotSpotlightCard series={spotlight} />

        {listItems.length > 0 && (
          <div className="flex flex-col gap-2.5 lg:justify-between">
            {listItems.map((item, i) => (
              <HotListRow key={item.id} series={item} rank={i + 2} />
            ))}
          </div>
        )}
      </div>
    </RevealSection>
  )
}
