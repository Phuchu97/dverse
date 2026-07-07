'use client'

import Link from 'next/link'
import { ArrowUpRight, Flame } from 'lucide-react'
import { RevealSection } from '@/components/react-bits'
import { SeriesCardTile } from '@/components/series/series-card'
import { cn } from '@/lib/utils'
import type { ContentBlock } from '@/lib/api/types'

type ContentBlockSectionProps = {
  block: ContentBlock
  index?: number
}

export function ContentBlockSection({ block, index = 0 }: ContentBlockSectionProps) {
  if (block.items.length === 0) return null

  const isTrending = block.id === 'trending'

  return (
    <RevealSection className="space-y-4" delay={index * 0.05}>
      <div className="flex items-center justify-between gap-4">
        <h2
          className={cn(
            'flex items-center gap-2 font-bold tracking-tight',
            isTrending ? 'text-xl sm:text-2xl' : 'text-lg font-semibold'
          )}
        >
          {isTrending && (
            <Flame
              className="h-[1.125rem] w-[1.125rem] fill-orange-500/35 text-orange-500 sm:h-5 sm:w-5"
              strokeWidth={2}
            />
          )}
          <span className={isTrending ? 'text-orange-500' : undefined}>{block.title}</span>
        </h2>
        {isTrending && (
          <Link
            href="/bang-xep-hang?type=rating"
            className="group inline-flex shrink-0 items-center gap-1 rounded-full bg-foreground/[0.04] px-3.5 py-1.5 text-xs font-medium ring-1 ring-border/50 transition-all duration-300 hover:bg-accent-muted hover:text-accent hover:ring-accent/30 active:scale-[0.98]"
          >
            Xem tất cả
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              strokeWidth={1.5}
            />
          </Link>
        )}
      </div>

      <div
        className={cn(
          'grid gap-4',
          isTrending
            ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
            : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
        )}
      >
        {block.items.map((item, i) => (
          <SeriesCardTile
            key={item.id}
            series={item}
            priority={i < 4}
            blockId={isTrending ? 'trending' : block.id === 'featured' ? 'featured' : undefined}
          />
        ))}
      </div>
    </RevealSection>
  )
}
