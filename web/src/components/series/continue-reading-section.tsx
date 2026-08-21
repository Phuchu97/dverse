'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { BookmarkCheck, ChevronLeft, ChevronRight } from 'lucide-react'
import { RevealSection } from '@/components/react-bits'
import { SectionHeading } from '@/components/series/section-heading'
import { CoverImage } from '@/components/ui/cover-image'
import { ViewAllRailCard } from '@/components/ui/list-pagination'
import { ProgressBar } from '@/components/ui/progress-bar'
import { overlayCardBottom, overlayFab } from '@/lib/overlays'
import { seriesProgress } from '@/lib/progress'
import { cn } from '@/lib/utils'
import type { ReadingProgress } from '@/lib/api/types'

export const HOME_READING_LIMIT = 5

const ICON_STROKE = 1.5
const CARD_SCROLL_STEP = 364

type ContinueReadingSectionProps = {
  items: ReadingProgress[]
  viewAllHref?: string
}

function ContinueCard({ item, priority }: { item: ReadingProgress; priority?: boolean }) {
  const series = item.series
  if (!series) return null

  const href = `/truyen/${series.slug}`
  // % HOÀN THÀNH CẢ BỘ. Chỉ fallback về vị trí trong chương khi server chưa trả
  // seriesProgress, để không tụt về 0% với bundle cũ.
  const prog = seriesProgress(item.seriesProgress, item.percent)
  const chapterLabel = item.chapter
    ? `Ch.${item.chapter.chapterNumber}${item.chapter.titleVn ? ` · ${item.chapter.titleVn}` : ''}`
    : 'Tiếp tục đọc'

  return (
    <Link
      href={href}
      className="group block cursor-pointer transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
    >
      <div className="rounded-xl bg-foreground/[0.03] p-1 ring-1 ring-border/40 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:ring-accent/30 group-hover:shadow-accent">
        <div className="relative aspect-[3/4] overflow-hidden rounded-[calc(var(--radius-xl)-0.25rem)] bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <CoverImage
            src={series.thumbnailUrl}
            alt={series.titleVn}
            fill
            sizes="168px"
            priority={priority}
            className="object-cover transition-transform duration-[580ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
          />
          <div className={cn('pointer-events-none absolute inset-0', overlayCardBottom)} />

          <span className="absolute left-2 top-2 z-10 rounded-full bg-black/50 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-white ring-1 ring-white/15">
            {prog.percent}%
            <span className="sr-only">
              {prog.hasData && prog.total > 0
                ? ` — đã đọc ${prog.read}/${prog.total} chương`
                : ' hoàn thành'}
            </span>
          </span>

          <div className="absolute inset-x-0 bottom-0 z-10 p-2">
            <ProgressBar
              value={prog.percent}
              tone="overlay"
              label={`Đã đọc ${prog.percent}% bộ truyện`}
            />
          </div>
        </div>
      </div>

      <h3 className="mt-2 truncate text-sm font-medium leading-snug transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-accent">
        {series.titleVn}
      </h3>
      <p className="mt-0.5 truncate text-[11px] text-muted">{chapterLabel}</p>
      {prog.hasData && prog.total > 0 && (
        <p className="mt-0.5 truncate font-mono text-[10px] tabular-nums text-muted/80">
          {prog.read}/{prog.total} chương
        </p>
      )}
    </Link>
  )
}

export function ContinueReadingSection({
  items,
  viewAllHref = '/thu-vien?tab=reading',
}: ContinueReadingSectionProps) {
  const visible = items.filter((i) => i.series).slice(0, HOME_READING_LIMIT)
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
        title="Tiếp tục đọc"
        icon={BookmarkCheck}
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
            'absolute -left-1 top-[38%] z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-foreground shadow-soft transition-all duration-300 hover:ring-accent/40 active:scale-95 disabled:pointer-events-none disabled:opacity-0 lg:flex',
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
            'absolute -right-1 top-[38%] z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-foreground shadow-soft transition-all duration-300 hover:ring-accent/40 active:scale-95 disabled:pointer-events-none disabled:opacity-0 lg:flex',
            overlayFab
          )}
        >
          <ChevronRight className="h-4 w-4" strokeWidth={ICON_STROKE} />
        </button>

        <div
          ref={railRef}
          onScroll={updateScrollState}
          className={cn(
            'flex gap-4 overflow-x-auto overscroll-x-contain py-2 pb-3 snap-x snap-mandatory scroll-smooth touch-pan-x',
            '[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
            '-mx-4 px-4 sm:-mx-0 sm:px-0 lg:px-1'
          )}
        >
          {visible.map((item, i) => (
            <div
              key={item.id}
              className="w-[148px] shrink-0 snap-start p-1 sm:w-[168px]"
            >
              <ContinueCard item={item} priority={i < 5} />
            </div>
          ))}
          <ViewAllRailCard href={viewAllHref} className="p-1" />
        </div>
      </div>
    </RevealSection>
  )
}
