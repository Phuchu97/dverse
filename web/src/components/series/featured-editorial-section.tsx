'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import { RevealSection } from '@/components/react-bits'
import { SectionHeading } from '@/components/series/section-heading'
import { SeriesCardTile } from '@/components/series/series-card'
import { btnGhostPill } from '@/lib/button-styles'
import { overlayFab } from '@/lib/overlays'
import { cn } from '@/lib/utils'
import type { SeriesCard } from '@/lib/api/types'

export const HOME_FEATURED_LIMIT = 20

const ICON_STROKE = 1.5
/** ~2 cột (168px + 16 gap) — 2 hàng nên cuộn theo cột */
const CARD_SCROLL_STEP = 364

type FeaturedEditorialSectionProps = {
  items: SeriesCard[]
  viewAllHref?: string
}

export function FeaturedEditorialSection({
  items,
  viewAllHref = '/tim-kiem?sort=rating',
}: FeaturedEditorialSectionProps) {
  const visible = items.slice(0, HOME_FEATURED_LIMIT)
  const railRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const updateScrollState = useCallback(() => {
    const el = railRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    setCanScrollLeft(scrollLeft > 4)
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4)
  }, [])

  useEffect(() => {
    updateScrollState()
    const el = railRef.current
    if (!el) return

    const observer = new ResizeObserver(updateScrollState)
    observer.observe(el)
    return () => observer.disconnect()
  }, [visible.length, updateScrollState])

  const scrollRail = (direction: -1 | 1) => {
    railRef.current?.scrollBy({
      left: direction * CARD_SCROLL_STEP,
      behavior: 'smooth',
    })
  }

  if (visible.length === 0) return null

  return (
    <RevealSection className="space-y-5">
      <SectionHeading
        title="Nổi bật"
        description="Tuyển chọn theo chất lượng, đáng đọc ngay."
        icon={Sparkles}
        iconClassName="text-accent-bright"
        titleClassName="text-accent-bright"
        href={viewAllHref}
      />

      <div className="relative">
        <button
          type="button"
          aria-label="Cuộn trái"
          onClick={() => scrollRail(-1)}
          disabled={!canScrollLeft}
          className={cn(
            'absolute -left-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-foreground shadow-soft transition-all duration-300 hover:ring-accent/40 active:scale-95 disabled:pointer-events-none disabled:opacity-0 lg:flex',
            overlayFab
          )}
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={ICON_STROKE} />
        </button>

        <button
          type="button"
          aria-label="Cuộn phải"
          onClick={() => scrollRail(1)}
          disabled={!canScrollRight}
          className={cn(
            'absolute -right-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-foreground shadow-soft transition-all duration-300 hover:ring-accent/40 active:scale-95 disabled:pointer-events-none disabled:opacity-0 lg:flex',
            overlayFab
          )}
        >
          <ChevronRight className="h-4 w-4" strokeWidth={ICON_STROKE} />
        </button>

        <div
          ref={railRef}
          onScroll={updateScrollState}
          className={cn(
            'grid grid-flow-col grid-rows-2 gap-x-4 gap-y-4 overflow-x-auto overscroll-x-contain py-2 pb-3 snap-x snap-mandatory scroll-smooth touch-pan-x',
            'auto-cols-[148px] sm:auto-cols-[168px]',
            '[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
            '-mx-4 px-4 sm:-mx-0 sm:px-0 lg:px-1'
          )}
        >
          {visible.map((item, i) => (
            <div key={item.id} className="w-[148px] snap-start p-1 sm:w-[168px]">
              <SeriesCardTile
                series={item}
                priority={i < 6}
                blockId="rating"
              />
            </div>
          ))}
        </div>
      </div>
    </RevealSection>
  )
}
