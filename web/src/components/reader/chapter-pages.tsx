'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { resolveMediaUrl } from '@/lib/api/client'
import type { ChapterPage } from '@/lib/api/types'
import { cn } from '@/lib/utils'

function LazyPage({ page, maxWidth }: { page: ChapterPage; maxWidth: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '400px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className="relative w-full" style={{ maxWidth }}>
      {visible ? (
        <Image
          src={resolveMediaUrl(page.imageUrl)}
          alt={`Trang ${page.pageNumber}`}
          width={page.width ?? 800}
          height={page.height ?? 1200}
          className="mx-auto h-auto w-full"
          sizes={`(max-width: ${maxWidth}px) 100vw, ${maxWidth}px`}
          unoptimized
        />
      ) : (
        <div
          className="skeleton mx-auto"
          style={{
            maxWidth,
            aspectRatio: page.width && page.height ? `${page.width}/${page.height}` : '2/3',
          }}
        />
      )}
    </div>
  )
}

export function ChapterPages({
  pages,
  maxWidth = 800,
  onPageVisible,
}: {
  pages: ChapterPage[]
  maxWidth?: number
  onPageVisible?: (pageNumber: number) => void
}) {
  const sorted = [...pages].sort((a, b) => a.pageNumber - b.pageNumber)

  return (
    <div className="mx-auto flex w-full flex-col items-center gap-0 bg-background">
      {sorted.map((page) => (
        <PageTracker key={page.id} pageNumber={page.pageNumber} onVisible={onPageVisible}>
          <LazyPage page={page} maxWidth={maxWidth} />
        </PageTracker>
      ))}
    </div>
  )
}

function PageTracker({
  pageNumber,
  onVisible,
  children,
}: {
  pageNumber: number
  onVisible?: (n: number) => void
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  // Giữ callback trong ref: nếu để nó trong deps, mỗi lần parent re-render là
  // observer bị tháo/gắn lại và bắn thêm một lần báo tiến độ.
  const cbRef = useRef(onVisible)
  useEffect(() => {
    cbRef.current = onVisible
  }, [onVisible])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) cbRef.current?.(pageNumber)
      },
      { threshold: 0.5 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [pageNumber])

  return <div ref={ref}>{children}</div>
}

function computeScrollPercent(el: HTMLElement) {
  const rect = el.getBoundingClientRect()
  const articleTop = rect.top + window.scrollY
  const articleHeight = el.offsetHeight
  if (articleHeight <= 0) return 0

  const viewportBottom = window.scrollY + window.innerHeight
  const readPx = viewportBottom - articleTop
  return Math.min(100, Math.max(0, Math.round((readPx / articleHeight) * 100)))
}

export function NovelReader({
  content,
  fontSize = 18,
  lineHeight = 1.8,
  onScrollProgress,
}: {
  content: string
  fontSize?: number
  lineHeight?: number
  onScrollProgress?: (percent: number) => void
}) {
  const articleRef = useRef<HTMLElement>(null)
  // Xem chú thích ở PageTracker: callback nằm trong ref để re-render của parent
  // không kéo theo một lần emit(true) trong cleanup.
  const cbRef = useRef(onScrollProgress)
  useEffect(() => {
    cbRef.current = onScrollProgress
  }, [onScrollProgress])

  useEffect(() => {
    const el = articleRef.current
    if (!el) return

    let lastSent = -1
    // window.setTimeout trả number (DOM), không phải NodeJS.Timeout
    let timer: number | null = null

    const emit = (force = false) => {
      const pct = computeScrollPercent(el)
      const delta = Math.abs(pct - lastSent)
      if (!force && lastSent >= 0 && delta < 3 && pct < 99) return
      lastSent = pct
      cbRef.current?.(pct)
    }

    const onScroll = () => {
      if (timer) return
      timer = window.setTimeout(() => {
        timer = null
        emit()
      }, 700)
    }

    emit(true)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (timer) window.clearTimeout(timer)
      emit(true)
    }
  }, [content])

  return (
    <article
      ref={articleRef}
      className={cn('mx-auto max-w-2xl px-4 py-8 text-current opacity-95')}
      style={{ fontSize, lineHeight }}
    >
      {content.split('\n').map((para, i) =>
        para.trim() ? (
          <p key={i} className="mb-4">
            {para}
          </p>
        ) : (
          <br key={i} />
        )
      )}
    </article>
  )
}
