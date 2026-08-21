'use client'

import Link from 'next/link'
import { Eye, Star } from 'lucide-react'
import { CoverImage } from '@/components/ui/cover-image'
import { RankMedalFrame, type RankMedal } from '@/components/series/rank-medal-frame'
import { resolveSeriesRating } from '@/components/ui/star-rating'
import { cn, formatGenreLabels, formatViewCount } from '@/lib/utils'
import type { RankingType, SeriesCard } from '@/lib/api/types'

type RankingCascadeStageProps = {
  items: SeriesCard[]
  rankingType: RankingType
  className?: string
}

const SLOT: Record<
  RankMedal,
  {
    size: string
    ring: string
    glow: string
    frame: string
  }
> = {
  1: {
    size: 'w-[8.75rem] sm:w-[10.5rem] md:w-[11.5rem]',
    ring: 'ring-[3px] ring-[#e8c547]/85',
    glow: 'shadow-[0_0_48px_-6px_rgba(232,197,71,0.75),0_0_80px_-20px_rgba(232,197,71,0.45)]',
    frame: 'h-[4.5rem] w-[4.5rem] sm:h-[5.25rem] sm:w-[5.25rem]',
  },
  2: {
    size: 'w-[7rem] sm:w-[8.25rem] md:w-[9rem]',
    ring: 'ring-2 ring-[#c8d0dc]/70',
    glow: 'shadow-[0_0_36px_-8px_rgba(200,208,220,0.55)]',
    frame: 'h-[3.75rem] w-[3.75rem] sm:h-[4.25rem] sm:w-[4.25rem]',
  },
  3: {
    size: 'w-[7rem] sm:w-[8.25rem] md:w-[9rem]',
    ring: 'ring-2 ring-[#c9956a]/75',
    glow: 'shadow-[0_0_36px_-8px_rgba(201,149,106,0.55)]',
    frame: 'h-[3.75rem] w-[3.75rem] sm:h-[4.25rem] sm:w-[4.25rem]',
  },
}

function PodiumSlot({ item, rank }: { item: SeriesCard; rank: RankMedal }) {
  const tone = SLOT[rank]
  const isFirst = rank === 1
  const genres = formatGenreLabels(item.genres, 3)

  return (
    <Link
      href={`/truyen/${item.slug}`}
      className={cn(
        'group relative flex flex-col items-center transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]',
        tone.size,
        isFirst && 'z-[1] -translate-y-3 sm:-translate-y-5'
      )}
    >
      <RankMedalFrame
        rank={rank}
        priority={isFirst}
        className={cn(
          'relative z-10 mb-2.5 transition-transform duration-500 group-hover:scale-105 sm:mb-3',
          tone.frame
        )}
      />

      <div
        className={cn(
          'relative w-full overflow-hidden rounded-[1.35rem] bg-[#1a1917] transition-transform duration-500 group-hover:scale-[1.02]',
          tone.ring,
          tone.glow,
          isFirst && 'rounded-[1.5rem]'
        )}
      >
        <div className="relative aspect-[3/4] w-full">
          <CoverImage
            src={item.thumbnailUrl}
            alt={item.titleVn}
            fill
            sizes={isFirst ? '(max-width: 640px) 180px, 220px' : '150px'}
            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            priority={isFirst}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
          {isFirst && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[radial-gradient(ellipse_at_bottom,rgba(232,197,71,0.28),transparent_70%)]"
            />
          )}
        </div>
      </div>

      <p
        className={cn(
          'mt-3 w-full text-center font-semibold leading-snug tracking-tight text-pretty text-white transition-colors duration-300 group-hover:text-[#7ee7ef]',
          isFirst ? 'line-clamp-2 text-sm sm:text-base' : 'line-clamp-2 text-xs sm:text-sm'
        )}
      >
        {item.titleVn}
      </p>
      {genres ? (
        <p className="mt-1 line-clamp-1 w-full text-center text-[10px] tracking-wide text-[#5eeaf0]/90 sm:text-[11px]">
          {genres}
        </p>
      ) : null}
    </Link>
  )
}

function SideMetric({ item, rankingType }: { item: SeriesCard; rankingType: RankingType }) {
  if (rankingType === 'rating') {
    const rating = resolveSeriesRating(item)
    return (
      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs tabular-nums text-white/90 sm:text-sm">
        <Star className="h-3.5 w-3.5 fill-[#e8c547] text-[#e8c547]" strokeWidth={0} aria-hidden />
        {rating > 0 ? rating.toFixed(1) : '—'}
      </span>
    )
  }

  if (rankingType === 'new') {
    return (
      <span className="inline-flex shrink-0 font-mono text-[11px] tabular-nums text-white/70 sm:text-xs">
        {item.latestChapter ? `Ch. ${item.latestChapter.chapterNumber}` : '—'}
      </span>
    )
  }

  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs tabular-nums text-white/90 sm:text-sm">
      <Eye className="h-3.5 w-3.5 text-white/55" strokeWidth={1.5} aria-hidden />
      {formatViewCount(item.viewCount ?? 0)}
    </span>
  )
}

function SideList({
  items,
  rankingType,
}: {
  items: SeriesCard[]
  rankingType: RankingType
}) {
  if (items.length === 0) return null

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.08]">
      <ul className="flex flex-1 flex-col divide-y divide-white/[0.06]">
        {items.map((item, i) => {
          const rank = i + 4
          const genres = formatGenreLabels(item.genres, 3)
          return (
            <li key={item.id} className="min-h-0 flex-1">
              <Link
                href={`/truyen/${item.slug}`}
                className="group flex h-full items-center gap-3 px-3.5 py-3 transition-colors duration-300 hover:bg-white/[0.04] sm:gap-3.5 sm:px-4 sm:py-3.5"
              >
                <span className="w-5 shrink-0 text-center font-mono text-base font-bold tabular-nums text-[#5eeaf0] sm:w-6 sm:text-lg">
                  {rank}
                </span>
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg ring-1 ring-white/10 sm:h-12 sm:w-12">
                  <CoverImage
                    src={item.thumbnailUrl}
                    alt={item.titleVn}
                    fill
                    sizes="48px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white transition-colors group-hover:text-[#7ee7ef]">
                    {item.titleVn}
                  </p>
                  {genres ? (
                    <p className="mt-0.5 truncate text-[11px] text-white/40">{genres}</p>
                  ) : (
                    <p className="mt-0.5 truncate text-[11px] text-white/35">{item.author || '—'}</p>
                  )}
                </div>
                <SideMetric item={item} rankingType={rankingType} />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Concept D: podium 2-1-3 + side list ranks 4–8 */
export function RankingCascadeStage({
  items,
  rankingType,
  className,
}: RankingCascadeStageProps) {
  const [first, second, third] = items
  const side = items.slice(3, 8)

  if (!first) return null

  return (
    <div
      className={cn(
        'grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-end lg:gap-8',
        className
      )}
    >
      <div
        className="flex items-end justify-center gap-4 sm:gap-6 md:gap-8"
        aria-label="Top 3 bảng xếp hạng"
      >
        {second ? (
          <PodiumSlot item={second} rank={2} />
        ) : (
          <span className={SLOT[2].size} aria-hidden />
        )}
        <PodiumSlot item={first} rank={1} />
        {third ? (
          <PodiumSlot item={third} rank={3} />
        ) : (
          <span className={SLOT[3].size} aria-hidden />
        )}
      </div>

      <SideList items={side} rankingType={rankingType} />
    </div>
  )
}
