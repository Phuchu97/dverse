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

  useEffect(() => {
    if (!onVisible) return
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onVisible(pageNumber)
      },
      { threshold: 0.5 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [pageNumber, onVisible])

  return <div ref={ref}>{children}</div>
}

export function NovelReader({
  content,
  fontSize = 18,
  lineHeight = 1.8,
}: {
  content: string
  fontSize?: number
  lineHeight?: number
}) {
  return (
    <article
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
