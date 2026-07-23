'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronLeft, ChevronRight, Eye, Star } from 'lucide-react'
import { gsap } from 'gsap'
import { CoverImage } from '@/components/ui/cover-image'
import {
  overlayImageBottom,
  overlayImageLtr,
  overlayTextPrimary,
  overlayTextSecondary,
} from '@/lib/overlays'
import { btnOnDark, btnPillIcon } from '@/lib/button-styles'
import { prefersReducedMotion } from '@/lib/gsap/presets'
import { cn, formatViewCount } from '@/lib/utils'
import type { HeroBannerItem, SeriesCard } from '@/lib/api/types'
import { buildStageSets, type StageSpotlight } from '@/components/series/featured-stage-utils'

const ICON_STROKE = 1.5

type FeaturedStageProps = {
  banners?: HeroBannerItem[]
  featured?: SeriesCard[]
}

/** Desktop primary — text + CTA overlay bottom-left trên ảnh (ref 01) */
function PrimarySpotlightDesktop({
  item,
  priority,
}: {
  item: StageSpotlight
  priority?: boolean
}) {
  return (
    <div className="group relative h-full min-h-[360px] w-full overflow-hidden xl:min-h-[400px]">
      <CoverImage
        src={item.imageUrl}
        alt={item.title}
        fill
        priority={priority}
        className="object-cover object-[center_20%] transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.02]"
        sizes="(max-width: 1024px) 100vw, 700px"
      />
      <div className={cn('pointer-events-none absolute inset-0', overlayImageLtr)} />
      <div className={cn('pointer-events-none absolute inset-0', overlayImageBottom)} />

      {item.chapterLabel && (
        <span className="absolute bottom-5 left-5 z-[1] rounded-md bg-black/55 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white/90 backdrop-blur-sm sm:bottom-auto sm:left-auto sm:right-5 sm:top-5">
          Mới · {item.chapterLabel}
        </span>
      )}

      <div className="absolute inset-0 flex flex-col justify-end p-6 lg:p-8">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-accent-bright">
          Nổi bật
        </span>
        <h2
          className={cn(
            'mt-2.5 max-w-[22rem] text-balance text-[1.75rem] font-bold leading-[1.08] tracking-[-0.035em] lg:text-[2.125rem]',
            overlayTextPrimary
          )}
        >
          {item.title}
        </h2>
        {item.subtitle && (
          <p className={cn('mt-2.5 line-clamp-2 max-w-sm text-[13px] leading-relaxed', overlayTextSecondary)}>
            {item.subtitle}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <Link
            href={item.readHref}
            className={cn('group/cta inline-flex items-center gap-2 py-2.5 pl-5 pr-2 text-sm font-medium', btnOnDark)}
          >
            Đọc ngay
            <span className={btnPillIcon}>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={ICON_STROKE} />
            </span>
          </Link>
          <Link
            href={item.href}
            className="inline-flex items-center rounded-full px-5 py-2.5 text-sm font-medium text-white ring-1 ring-white/35 transition-all duration-300 hover:bg-white/10 hover:ring-white/55 active:scale-[0.98]"
          >
            Chi tiết
          </Link>
        </div>

        {(item.rating != null || item.viewCount != null || item.formatLabel) && (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/75">
            {item.rating != null && (
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Star className="h-3.5 w-3.5 fill-star text-star" strokeWidth={0} />
                {item.rating.toFixed(1)}
              </span>
            )}
            {item.viewCount != null && (
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Eye className="h-3.5 w-3.5" strokeWidth={ICON_STROKE} />
                {formatViewCount(item.viewCount)}
              </span>
            )}
            {item.formatLabel && (
              <span className="font-medium tracking-wide text-white/60">{item.formatLabel}</span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/** Mobile primary — ảnh riêng, chữ + CTA dưới (ref 02) */
function PrimarySpotlightMobile({
  item,
  priority,
}: {
  item: StageSpotlight
  priority?: boolean
}) {
  return (
    <div className="space-y-4">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl ring-1 ring-border/40">
        <CoverImage
          src={item.imageUrl}
          alt={item.title}
          fill
          priority={priority}
          className="object-cover object-center"
          sizes="100vw"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
        <span className="absolute left-3 top-3 rounded-md bg-accent px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-on-accent">
          Nổi bật
        </span>
      </div>

      <div className="flex items-start justify-between gap-4 px-0.5">
        <div className="min-w-0 flex-1">
          <h2 className="text-balance text-2xl font-bold leading-[1.1] tracking-[-0.03em]">
            {item.title}
          </h2>
          {item.formatLabel && (
            <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
              {item.formatLabel}
            </p>
          )}
          {item.subtitle && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{item.subtitle}</p>
          )}
        </div>
        <Link
          href={item.readHref}
          className="group shrink-0 rounded-xl bg-accent px-3.5 py-3 text-center text-[11px] font-bold uppercase tracking-[0.12em] text-on-accent transition-all duration-300 hover:bg-accent-hover active:scale-[0.98]"
        >
          Đọc
          <br />
          ngay
          <ArrowRight
            className="mx-auto mt-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            strokeWidth={ICON_STROKE}
          />
        </Link>
      </div>
    </div>
  )
}

/** Satellite — full-bleed image, title overlay (ref 01) */
function SatelliteCard({ item }: { item: StageSpotlight }) {
  return (
    <Link
      href={item.href}
      className="group relative min-h-[172px] flex-1 overflow-hidden rounded-2xl ring-1 ring-border/40 transition-all duration-300 hover:ring-accent/30 active:scale-[0.99] xl:min-h-[192px]"
    >
      <CoverImage
        src={item.imageUrl}
        alt={item.title}
        fill
        className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
        sizes="(max-width: 1024px) 45vw, 320px"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
        <p className="line-clamp-2 text-[13px] font-semibold leading-snug tracking-tight text-white">
          {item.title}
        </p>
        {item.subtitle && (
          <p className="mt-1 line-clamp-1 text-[11px] text-white/65">{item.subtitle}</p>
        )}
        {item.viewCount != null && (
          <p className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] tabular-nums text-white/70">
            <Eye className="h-3 w-3" strokeWidth={ICON_STROKE} />
            {formatViewCount(item.viewCount)}
          </p>
        )}
      </div>
    </Link>
  )
}

function StageSetView({ set, priority }: { set: StageSpotlight[]; priority?: boolean }) {
  const primary = set[0]
  const satellites = set.slice(1, 3)
  if (!primary) return null

  return (
    <>
      {/* Desktop 3-up — tỷ lệ ~1.55 : 1 (ref 01) */}
      <div className="hidden h-[400px] gap-3 lg:grid lg:grid-cols-[1.55fr_1fr] xl:h-[420px] xl:gap-3.5">
        <div className="overflow-hidden rounded-2xl ring-1 ring-border/40">
          <PrimarySpotlightDesktop item={primary} priority={priority} />
        </div>
        {satellites.length > 0 ? (
          <div className="flex min-h-0 flex-col gap-3 xl:gap-3.5">
            {satellites.map((item) => (
              <SatelliteCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-card/50 ring-1 ring-border/30" />
        )}
      </div>

      {/* Mobile / tablet */}
      <div className="space-y-5 lg:hidden">
        <PrimarySpotlightMobile item={primary} priority={priority} />
        {satellites.length > 0 && (
          <>
            <div className="h-px bg-border/50" />
            <div className="grid grid-cols-2 gap-3">
              {satellites.map((item) => (
                <SatelliteCard key={item.id} item={item} />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  )
}

export function FeaturedStage({ banners = [], featured = [] }: FeaturedStageProps) {
  const sets = buildStageSets(banners, featured)
  const [index, setIndex] = useState(0)
  const contentRef = useRef<HTMLDivElement>(null)
  const count = sets.length
  const current = sets[index]

  const goTo = useCallback(
    (next: number) => {
      if (count <= 1) return
      setIndex((next + count) % count)
    },
    [count]
  )

  useEffect(() => {
    if (!contentRef.current || prefersReducedMotion() || count <= 1) return
    gsap.fromTo(
      contentRef.current,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }
    )
  }, [index, count])

  if (!current?.length) return null

  return (
    <section className="w-full" aria-label="Truyện nổi bật">
      <div ref={contentRef}>
        <StageSetView set={current} priority={index === 0} />
      </div>

      {/* Controls dưới stage — ref 01: « 01 — 05 » + Xem tất cả */}
      <div className="mt-4 flex items-center justify-between gap-3 sm:mt-5">
        {count > 1 ? (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground/[0.04] text-foreground ring-1 ring-border/50 transition-all duration-300 hover:bg-foreground/[0.07] active:scale-95"
              aria-label="Bộ nổi bật trước"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={ICON_STROKE} />
            </button>
            <span className="min-w-[4.5rem] text-center font-mono text-[11px] tabular-nums tracking-wide text-muted">
              {String(index + 1).padStart(2, '0')} — {String(count).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground/[0.04] text-foreground ring-1 ring-border/50 transition-all duration-300 hover:bg-foreground/[0.07] active:scale-95"
              aria-label="Bộ nổi bật tiếp theo"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={ICON_STROKE} />
            </button>
          </div>
        ) : (
          <span />
        )}

        <Link
          href="/tim-kiem"
          className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent transition-colors hover:text-accent-hover"
        >
          Xem tất cả
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={ICON_STROKE} />
        </Link>
      </div>
    </section>
  )
}
