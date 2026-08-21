'use client'

import { SeriesCardTile } from '@/components/series/series-card'
import { cn } from '@/lib/utils'
import type { SeriesCard } from '@/lib/api/types'

type SeriesCardRailProps = {
  items: SeriesCard[]
  blockId?: 'featured' | 'trending' | 'following' | 'rating'
  priorityCount?: number
  className?: string
}

/** Grid desktop; rail vuốt ngang trên mobile & tablet (< lg). */
export function SeriesCardRail({
  items,
  blockId,
  priorityCount = 5,
  className,
}: SeriesCardRailProps) {
  return (
    <div
      className={cn(
        'flex gap-4 overflow-x-auto overscroll-x-contain pb-1 snap-x snap-mandatory scroll-smooth touch-pan-x',
        '[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        'max-lg:-mx-4 max-lg:px-4',
        'lg:grid lg:grid-cols-5 lg:overflow-visible lg:snap-none lg:pb-0 lg:mx-0 lg:px-0',
        className
      )}
    >
      {items.map((item, i) => (
        <div
          key={item.id}
          className="w-[42vw] max-w-[168px] shrink-0 snap-start sm:w-[36vw] sm:max-w-[180px] lg:w-auto lg:max-w-none lg:shrink"
        >
          <SeriesCardTile
            series={item}
            priority={i < priorityCount}
            blockId={blockId}
          />
        </div>
      ))}
    </div>
  )
}
