'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { CoverImage } from '@/components/ui/cover-image'
import { overlayFab, overlayDotIdle, overlayIconAccent, overlayImageBottom, overlayImageLtr, overlayTextMuted, overlayTextPrimary, overlayTextSecondary } from '@/lib/overlays'
import { btnOnDark } from '@/lib/button-styles'
import { cn, formatViewCount } from '@/lib/utils'
import type { SeriesCard } from '@/lib/api/types'

type HeroBannerProps = {
  items?: SeriesCard[]
}

export function HeroBanner({ items = [] }: HeroBannerProps) {
  const [index, setIndex] = useState(0)
  const count = items.length
  const featured = items[index]

  const goTo = useCallback(
    (next: number) => {
      if (count === 0) return
      setIndex((next + count) % count)
    },
    [count]
  )

  useEffect(() => {
    if (count <= 1) return
    const timer = window.setInterval(() => goTo(index + 1), 8000)
    return () => window.clearInterval(timer)
  }, [count, goTo, index])

  if (!featured) return null

  const bannerSrc = featured.bannerUrl ?? featured.thumbnailUrl

  return (
    <div
      className="w-full rounded-2xl bg-foreground/[0.03] p-1.5 ring-1 ring-border/40"
      aria-roledescription="carousel"
      aria-label="Truyện nổi bật"
    >
      <div className="relative w-full overflow-hidden rounded-[calc(var(--radius-2xl)-0.375rem)] bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        <Link
          href={`/truyen/${featured.slug}`}
          className="group relative block w-full"
          aria-label={`Đọc ${featured.titleVn}`}
        >
          <div className="relative aspect-[21/9] min-h-[200px] w-full overflow-hidden sm:min-h-[240px] md:min-h-[280px]">
            <CoverImage
              key={featured.id}
              src={bannerSrc}
              alt={featured.titleVn}
              fill
              className="object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.02]"
              priority={index === 0}
              sizes="(max-width: 768px) 100vw, 1180px"
            />
            <div className={cn('pointer-events-none absolute inset-0', overlayImageLtr)} />
            <div className={cn('pointer-events-none absolute inset-0', overlayImageBottom)} />

            <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7 md:p-8">
              <span className={cn('font-mono text-[11px] uppercase tracking-[0.2em]', overlayIconAccent)}>
                Nổi bật
              </span>
              <h2 className={cn('mt-2 max-w-md text-balance text-2xl font-bold leading-tight tracking-tight sm:text-3xl', overlayTextPrimary)}>
                {featured.titleVn}
              </h2>
              {featured.author && (
                <p className={cn('mt-1.5 text-sm', overlayTextSecondary)}>{featured.author}</p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className={cn('inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5', btnOnDark)}>
                  Đọc ngay
                  <ArrowRight className="h-3 w-3" strokeWidth={1.5} />
                </span>
                {featured.latestChapter && (
                  <span className={cn('font-mono text-xs tabular-nums', overlayIconAccent)}>
                    Ch.{featured.latestChapter.chapterNumber} mới
                  </span>
                )}
                {featured.viewCount != null && (
                  <span className={cn('font-mono text-xs tabular-nums', overlayTextMuted)}>
                    {formatViewCount(featured.viewCount)} lượt xem
                  </span>
                )}
              </div>
            </div>
          </div>
        </Link>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault()
                goTo(index - 1)
              }}
              className={cn('absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-foreground shadow-soft transition-all duration-300 hover:ring-accent/40 active:scale-95', overlayFab)}
              aria-label="Truyện trước"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault()
                goTo(index + 1)
              }}
              className={cn('absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-foreground shadow-soft transition-all duration-300 hover:ring-accent/40 active:scale-95', overlayFab)}
              aria-label="Truyện tiếp theo"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </button>

            <div
              className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5"
              role="tablist"
              aria-label="Chọn truyện nổi bật"
            >
              {items.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={item.titleVn}
                  onClick={(e) => {
                    e.preventDefault()
                    setIndex(i)
                  }}
                  className={cn(
                    'h-1.5 rounded-full transition-all duration-300',
                    i === index
                      ? 'w-6 bg-accent'
                      : cn('w-1.5', overlayDotIdle)
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
