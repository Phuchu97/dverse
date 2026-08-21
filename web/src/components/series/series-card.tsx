'use client'

import Link from 'next/link'
import { Eye, Heart } from 'lucide-react'
import { CoverImage } from '@/components/ui/cover-image'
import { GlareHover } from '@/components/react-bits'
import { SeriesHoverReadCta } from '@/components/series/series-hover-read-cta'
import { overlayBadge, overlayCardBottom, overlayCardBottomSoft, overlayIconAccent } from '@/lib/overlays'
import { resolveSeriesRating, StarRating } from '@/components/ui/star-rating'
import { cn, formatViewCount } from '@/lib/utils'
import type { SeriesCard } from '@/lib/api/types'

type SeriesCardProps = {
  series: SeriesCard
  className?: string
  priority?: boolean
  /** Home block id: featured | recent | trending | following */
  blockId?: string
}

function SeriesCardMeta({ series, blockId }: { series: SeriesCard; blockId?: string }) {
  if (blockId === 'featured') {
    return (
      <span className="inline-flex items-center gap-1.5 text-muted">
        <Eye className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.5} aria-hidden />
        <span className="font-mono text-[11px] tabular-nums text-foreground/75">
          {formatViewCount(series.viewCount ?? 0)}
        </span>
      </span>
    )
  }

  if (blockId === 'rating') {
    const rating = resolveSeriesRating(series)
    return (
      <span className="flex w-full items-center justify-between gap-2">
        <StarRating rating={rating} ratingCount={series.ratingCount} size="xs" showValue />
        <span className="inline-flex shrink-0 items-center gap-1.5 text-muted">
          <Eye className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.5} aria-hidden />
          <span className="font-mono text-[11px] tabular-nums text-foreground/75">
            {formatViewCount(series.viewCount ?? 0)}
          </span>
        </span>
      </span>
    )
  }

  if (blockId === 'trending' || blockId === 'following') {
    const rating = resolveSeriesRating(series)

    return (
      <span className="flex w-full items-center justify-between gap-2">
        <StarRating rating={rating} ratingCount={series.ratingCount} size="xs" />
        <span className="inline-flex shrink-0 items-center gap-1.5 text-muted">
          <Heart
            className="h-3.5 w-3.5 shrink-0 fill-accent/25 text-accent"
            strokeWidth={1.5}
            aria-hidden
          />
          <span className="font-mono text-[11px] tabular-nums text-foreground/75">
            {formatViewCount(series.favoriteCount ?? 0)}
          </span>
        </span>
      </span>
    )
  }

  return null
}

export function SeriesCardTile({ series, className, priority, blockId }: SeriesCardProps) {
  const showMetaRow =
    blockId === 'featured' ||
    blockId === 'trending' ||
    blockId === 'following' ||
    blockId === 'rating'
  const showHoverReadCta =
    blockId === 'trending' || blockId === 'following' || blockId === 'rating'
  /** Badge Ch.x — không hiện ở Nổi bật / Mới cập nhật */
  const showChapterBadge = blockId === 'following'
  const href = `/truyen/${series.slug}`

  return (
    <Link
      href={href}
      className={cn(
        'series-card-link group block cursor-pointer transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]',
        className
      )}
    >
      {/* Double-Bezel: outer shell + inner core */}
      <div className="cursor-pointer rounded-xl bg-foreground/[0.03] p-1 ring-1 ring-border/40 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:ring-accent/30 group-hover:shadow-accent">
        <div className="relative aspect-[3/4] cursor-pointer overflow-hidden rounded-[calc(var(--radius-xl)-0.25rem)] bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <GlareHover className="absolute inset-0">
            <CoverImage
            src={series.thumbnailUrl}
            alt={series.titleVn}
            fill
            sizes="(max-width: 640px) 40vw, 180px"
            className={cn(
              'cursor-pointer object-cover transition-transform ease-[cubic-bezier(0.22,1,0.36,1)]',
              showHoverReadCta
                ? 'duration-[580ms] group-hover:scale-[1.06]'
                : 'duration-500 group-hover:scale-[1.04]'
            )}
            priority={priority}
          />
          {showHoverReadCta ? (
            <>
              <div className={cn('pointer-events-none absolute inset-0', overlayCardBottom)} />
              {showChapterBadge && series.latestChapter && (
                <span className={cn('absolute left-2.5 top-2.5 z-10 rounded-full px-2.5 py-0.5 font-mono text-[10px] tabular-nums text-accent', overlayBadge)}>
                  Ch.{series.latestChapter.chapterNumber}
                </span>
              )}
              <SeriesHoverReadCta label="Đọc ngay" />
            </>
          ) : (
            <div className={cn('absolute inset-x-0 bottom-0 p-2 pt-8', overlayCardBottomSoft)}>
              {showChapterBadge && series.latestChapter && (
                <span className={cn('font-mono text-[10px] tabular-nums', overlayIconAccent)}>
                  Ch.{series.latestChapter.chapterNumber}
                </span>
              )}
            </div>
          )}
          </GlareHover>
        </div>
      </div>
      <h3 className="mt-2 truncate text-sm font-medium leading-snug transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-accent">
        {series.titleVn}
      </h3>
      {showMetaRow && (
        <div className="mt-0.5">
          <SeriesCardMeta series={series} blockId={blockId} />
        </div>
      )}
    </Link>
  )
}

export function SeriesCardCompact({ series }: { series: SeriesCard }) {
  return (
    <Link
      href={`/truyen/${series.slug}`}
      className="flex gap-3 rounded-lg bg-card/78 p-2 ring-1 ring-border/50 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:ring-accent/30 active:scale-[0.99]"
    >
      <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-md">
        <CoverImage src={series.thumbnailUrl} alt={series.titleVn} fill sizes="48px" className="object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-1 text-sm font-medium">{series.titleVn}</p>
        {series.latestChapter && (
          <p className="text-xs text-muted">
            Chương {series.latestChapter.chapterNumber}
            {series.latestChapter.titleVn ? ` · ${series.latestChapter.titleVn}` : ''}
          </p>
        )}
      </div>
    </Link>
  )
}
