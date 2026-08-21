'use client'

import Link from 'next/link'
import { CoverImage } from '@/components/ui/cover-image'
import { RankMedalFrame, type RankMedal } from '@/components/series/rank-medal-frame'
import { cn } from '@/lib/utils'
import type { SeriesCard } from '@/lib/api/types'

type RankingPodiumProps = {
  items: SeriesCard[]
  className?: string
}

const SLOT = {
  1: {
    shell:
      'bg-[linear-gradient(160deg,rgba(240,215,140,0.35),rgba(201,162,39,0.12))] ring-2 ring-[#c9a227]/70 shadow-[0_0_40px_-10px_rgba(201,162,39,0.55)]',
    size: 'w-[7.5rem] sm:w-36 md:w-40',
    frame: 'h-[4.25rem] w-[4.25rem] sm:h-[4.75rem] sm:w-[4.75rem]',
  },
  2: {
    shell: 'bg-foreground/[0.04] ring-1 ring-[#c8ccd2]/45 shadow-soft',
    size: 'w-[6.25rem] sm:w-28 md:w-[7.25rem]',
    frame: 'h-[3.5rem] w-[3.5rem] sm:h-16 sm:w-16',
  },
  3: {
    shell: 'bg-foreground/[0.04] ring-1 ring-[#c9956a]/50 shadow-soft',
    size: 'w-[6.25rem] sm:w-28 md:w-[7.25rem]',
    frame: 'h-[3.5rem] w-[3.5rem] sm:h-16 sm:w-16',
  },
} as const

function PodiumSlot({
  item,
  rank,
}: {
  item: SeriesCard
  rank: RankMedal
}) {
  const tone = SLOT[rank]
  const isFirst = rank === 1

  return (
    <Link
      href={`/truyen/${item.slug}`}
      className={cn(
        'group relative flex flex-col items-center transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]',
        tone.size,
        isFirst && 'z-[1] -translate-y-2 sm:-translate-y-3'
      )}
    >
      {/* Khung hạng — nằm hoàn toàn phía trên cover, không đè ảnh */}
      <RankMedalFrame
        rank={rank}
        priority={isFirst}
        className={cn(
          'relative z-10 mb-2 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105 sm:mb-2.5',
          tone.frame
        )}
      />

      <div
        className={cn(
          'relative w-full rounded-[1.65rem] p-[3px] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.02]',
          tone.shell,
          isFirst &&
            'rounded-[1.85rem] p-[4px] group-hover:shadow-[0_0_48px_-8px_rgba(201,162,39,0.7)]'
        )}
      >
        <div
          className={cn(
            'relative aspect-[3/4] overflow-hidden rounded-[calc(1.65rem-3px)] bg-card',
            isFirst && 'rounded-[calc(1.85rem-4px)]'
          )}
        >
          <CoverImage
            src={item.thumbnailUrl}
            alt={item.titleVn}
            fill
            sizes={isFirst ? '(max-width: 640px) 160px, 200px' : '130px'}
            className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.05]"
            priority={isFirst}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-80" />
        </div>
      </div>

      <p
        className={cn(
          'mt-3 w-full text-center font-semibold leading-snug tracking-tight text-pretty transition-colors duration-300 group-hover:text-accent',
          isFirst ? 'line-clamp-2 text-sm sm:text-base' : 'line-clamp-2 text-xs sm:text-sm'
        )}
      >
        {item.titleVn}
      </p>
    </Link>
  )
}

/** Podium Top 1–3 với khung avatar trang trí. */
export function RankingPodium({ items, className }: RankingPodiumProps) {
  const [first, second, third] = items
  if (!first) return null

  return (
    <div
      className={cn('flex items-end justify-center gap-5 sm:gap-8 md:gap-10', className)}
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
  )
}
