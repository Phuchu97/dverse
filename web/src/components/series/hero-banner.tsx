'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type TouchEvent,
} from 'react'
import Link from 'next/link'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { CoverImage } from '@/components/ui/cover-image'
import {
  overlayDotIdle,
  overlayFab,
  overlayIconAccent,
  overlayImageBottom,
  overlayImageLtr,
  overlayTextPrimary,
  overlayTextSecondary,
} from '@/lib/overlays'
import { btnOnDark } from '@/lib/button-styles'
import { prefersReducedMotion } from '@/lib/gsap/presets'
import { cn } from '@/lib/utils'
import type { HeroBannerItem } from '@/lib/api/types'

gsap.registerPlugin(useGSAP)

type HeroBannerProps = {
  items?: HeroBannerItem[]
}

const SLIDE_EASE = 'power3.inOut'
const SLIDE_DURATION = 0.58
const SLIDE_OFFSET = 56

function slideDirection(from: number, to: number, count: number) {
  if (from === to || count <= 1) return 0
  let diff = to - from
  if (diff > count / 2) diff -= count
  if (diff < -count / 2) diff += count
  return diff > 0 ? 1 : -1
}

function SlideContent({
  item,
  showCta,
  priority = false,
  isActive,
}: {
  item: HeroBannerItem
  showCta: boolean
  priority?: boolean
  isActive: boolean
}) {
  const href = item.href || ''
  const hasLink = !!item.href

  const inner = (
    <div className="relative aspect-[21/9] min-h-[200px] w-full overflow-hidden sm:min-h-[240px] md:min-h-[280px]">
      <CoverImage
        src={item.imageUrl}
        alt={item.title}
        fill
        className="object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover/slide:scale-[1.025]"
        priority={priority}
        sizes="(max-width: 768px) 100vw, 1180px"
      />
      <div className={cn('pointer-events-none absolute inset-0', overlayImageLtr)} />
      <div className={cn('pointer-events-none absolute inset-0', overlayImageBottom)} />

      <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7 md:p-8">
        <span
          className={cn(
            'font-mono text-[11px] uppercase tracking-[0.2em]',
            overlayIconAccent
          )}
        >
          Nổi bật
        </span>
        <h2
          className={cn(
            'mt-2 max-w-md text-balance text-2xl font-bold leading-tight tracking-tight sm:text-3xl',
            overlayTextPrimary
          )}
        >
          {item.title}
        </h2>
        {item.subtitle && (
          <p className={cn('mt-1.5 text-sm', overlayTextSecondary)}>{item.subtitle}</p>
        )}
        {showCta && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover/slide:translate-x-0.5',
                btnOnDark
              )}
            >
              Khám phá
              <ArrowRight className="h-3 w-3" strokeWidth={1.5} />
            </span>
          </div>
        )}
      </div>
    </div>
  )

  if (hasLink) {
    return (
      <Link
        href={href}
        className="group/slide relative block w-full outline-none"
        aria-label={item.title}
        tabIndex={isActive ? 0 : -1}
        aria-hidden={!isActive}
      >
        {inner}
      </Link>
    )
  }

  return (
    <div className="group/slide relative block w-full" aria-hidden={!isActive}>
      {inner}
    </div>
  )
}

export function HeroBanner({ items = [] }: HeroBannerProps) {
  const [index, setIndex] = useState(0)
  const [hovering, setHovering] = useState(false)
  const viewportRef = useRef<HTMLDivElement>(null)
  const slideRefs = useRef<(HTMLDivElement | null)[]>([])
  const prevIndexRef = useRef(0)
  const isAnimatingRef = useRef(false)
  const touchStartX = useRef<number | null>(null)
  const touchStartY = useRef<number | null>(null)
  const didSwipe = useRef(false)
  const count = items.length

  const goTo = useCallback(
    (next: number) => {
      if (count === 0 || isAnimatingRef.current) return
      const normalized = ((next % count) + count) % count
      if (normalized === index) return
      setIndex(normalized)
    },
    [count, index]
  )

  useGSAP(
    (_ctx, contextSafe) => {
      const slides = slideRefs.current
      const prev = prevIndexRef.current
      const next = index

      if (count === 0) return

      const outgoing = slides[prev]
      const incoming = slides[next]
      if (!incoming) return

      const reduced = prefersReducedMotion()

      if (prev === next) {
        slides.forEach((slide, i) => {
          if (!slide) return
          gsap.set(slide, {
            autoAlpha: i === next ? 1 : 0,
            x: 0,
            zIndex: i === next ? 2 : 1,
          })
        })
        return
      }

      if (!outgoing) {
        gsap.set(incoming, { autoAlpha: 1, x: 0, zIndex: 2 })
        prevIndexRef.current = next
        return
      }

      const dir = slideDirection(prev, next, count)
      isAnimatingRef.current = true

      if (reduced) {
        gsap.set(outgoing, { autoAlpha: 0, x: 0, zIndex: 1 })
        gsap.set(incoming, { autoAlpha: 1, x: 0, zIndex: 2 })
        isAnimatingRef.current = false
        prevIndexRef.current = next
        return
      }

      gsap.killTweensOf(slides)
      gsap.set(incoming, {
        autoAlpha: 1,
        x: dir * SLIDE_OFFSET,
        zIndex: 3,
      })
      gsap.set(outgoing, { zIndex: 2 })

      gsap
        .timeline({
          defaults: { ease: SLIDE_EASE, duration: SLIDE_DURATION },
          onComplete: contextSafe(() => {
            slides.forEach((slide, i) => {
              if (!slide) return
              gsap.set(slide, {
                x: 0,
                zIndex: i === next ? 2 : 1,
                autoAlpha: i === next ? 1 : 0,
              })
            })
            isAnimatingRef.current = false
            prevIndexRef.current = next
          }),
        })
        .to(outgoing, { autoAlpha: 0, x: dir * -SLIDE_OFFSET * 0.65 }, 0)
        .to(incoming, { x: 0 }, 0)
    },
    { scope: viewportRef, dependencies: [index, count], revertOnUpdate: false }
  )

  useEffect(() => {
    if (count <= 1 || hovering) return
    const timer = window.setInterval(() => {
      if (isAnimatingRef.current) return
      setIndex((current) => (current + 1) % count)
    }, 8000)
    return () => window.clearInterval(timer)
  }, [count, hovering, index])

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = event.touches[0].clientX
    touchStartY.current = event.touches[0].clientY
    didSwipe.current = false
  }

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || touchStartY.current === null) return

    const deltaX = event.changedTouches[0].clientX - touchStartX.current
    const deltaY = event.changedTouches[0].clientY - touchStartY.current
    touchStartX.current = null
    touchStartY.current = null

    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return
    didSwipe.current = true
    if (deltaX > 0) goTo(index - 1)
    else goTo(index + 1)
  }

  if (count === 0) return null

  return (
    <div
      className="w-full rounded-2xl bg-foreground/[0.03] ring-1 ring-border/40"
      aria-roledescription="carousel"
      aria-label="Banner trang chủ"
    >
      <div
        ref={viewportRef}
        className="group/viewport relative w-full overflow-hidden rounded-[calc(var(--radius-2xl)-0.375rem)] bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] touch-pan-y"
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onTouchStart={count > 1 ? handleTouchStart : undefined}
        onTouchEnd={count > 1 ? handleTouchEnd : undefined}
      >
        <div className="relative w-full">
          {items.map((item, i) => (
            <div
              key={item.id}
              ref={(el) => {
                slideRefs.current[i] = el
              }}
              className={cn(
                'absolute inset-0 will-change-transform',
                i === index ? 'pointer-events-auto' : 'pointer-events-none'
              )}
              aria-hidden={i !== index}
              onClickCapture={(event) => {
                if (didSwipe.current) {
                  event.preventDefault()
                  event.stopPropagation()
                  didSwipe.current = false
                }
              }}
            >
              <SlideContent
                item={item}
                showCta={!!item.href}
                priority={i === 0}
                isActive={i === index}
              />
            </div>
          ))}

          <div
            className="pointer-events-none aspect-[21/9] min-h-[200px] w-full sm:min-h-[240px] md:min-h-[280px]"
            aria-hidden
          />
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault()
                goTo(index - 1)
              }}
              className={cn(
                'absolute left-3 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-foreground shadow-soft transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-105 hover:ring-accent/40 active:scale-95 lg:flex',
                overlayFab
              )}
              aria-label="Banner trước"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault()
                goTo(index + 1)
              }}
              className={cn(
                'absolute right-3 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-foreground shadow-soft transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-105 hover:ring-accent/40 active:scale-95 lg:flex',
                overlayFab
              )}
              aria-label="Banner tiếp theo"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </button>

            <div
              className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5"
              role="tablist"
              aria-label="Chọn banner"
            >
              {items.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={item.title}
                  onClick={(e) => {
                    e.preventDefault()
                    goTo(i)
                  }}
                  className={cn(
                    'h-1.5 rounded-full transition-[width,background-color,transform] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-110 active:scale-95',
                    i === index ? 'w-6 bg-accent' : cn('w-1.5', overlayDotIdle)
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
