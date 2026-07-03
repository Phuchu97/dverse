'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'
import { appApi } from '@/lib/api/app'
import { resolveMediaUrl } from '@/lib/api/client'
import { SeriesCardCompact } from '@/components/series/series-card'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { useIsAuthenticated } from '@/stores/auth-store'

const tabs = [
  { id: 'reading', label: 'Đang đọc' },
  { id: 'favorites', label: 'Yêu thích' },
  { id: 'completed', label: 'Hoàn thành' },
  { id: 'downloads', label: 'Tải về' },
] as const

function ProgressCard({
  series,
  chapter,
  percent,
}: {
  series: NonNullable<import('@/lib/api/types').ReadingProgress['series']>
  chapter?: import('@/lib/api/types').ChapterSummary
  percent: number
}) {
  const href = chapter ? `/chuong/${chapter.id}` : `/truyen/${series.slug}`

  return (
    <Link
      href={href}
      className="block rounded-lg bg-card/78 p-3 ring-1 ring-border/50 transition-colors hover:ring-accent/30"
    >
      <div className="flex gap-3">
        <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-md">
          <Image
            src={resolveMediaUrl(series.thumbnailUrl)}
            alt={series.titleVn}
            fill
            sizes="48px"
            className="object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-1 text-sm font-medium">{series.titleVn}</p>
          {chapter && (
            <p className="text-xs text-muted">
              Ch.{chapter.chapterNumber}
              {chapter.titleVn ? ` · ${chapter.titleVn}` : ''}
            </p>
          )}
        </div>
      </div>
      <div className="mt-2">
        <div className="h-1 overflow-hidden rounded-full bg-background">
          <div
            className="h-full rounded-full bg-accent transition-all"
            style={{ width: `${Math.min(100, percent)}%` }}
          />
        </div>
        <p className="mt-1 text-right text-[10px] font-mono text-muted">{Math.round(percent)}%</p>
      </div>
    </Link>
  )
}

export default function LibraryPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('reading')
  const isAuth = useIsAuthenticated()

  const readingQuery = useQuery({
    queryKey: ['library-reading'],
    queryFn: () => appApi.listReading(),
    enabled: isAuth && tab === 'reading',
  })

  const favoritesQuery = useQuery({
    queryKey: ['library-favorites'],
    queryFn: () => appApi.listFavorites(),
    enabled: isAuth && tab === 'favorites',
  })

  const completedQuery = useQuery({
    queryKey: ['library-completed'],
    queryFn: () => appApi.listCompleted(),
    enabled: isAuth && tab === 'completed',
  })

  if (!isAuth) {
    return (
      <PageTransition className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">Thư viện cá nhân</h1>
        <p className="mt-2 text-sm text-muted">Đăng nhập để xem truyện đang đọc và yêu thích.</p>
        <Link
          href="/dang-nhap"
          className="mt-6 rounded-full bg-accent px-6 py-2 text-sm font-medium text-background"
        >
          Đăng nhập
        </Link>
      </PageTransition>
    )
  }

  return (
    <PageTransition className="mx-auto w-full max-w-4xl px-4 py-6">
      <h1 className="text-2xl font-bold">Thư viện</h1>

      <div className="mt-6 flex gap-2 overflow-x-auto border-b border-border pb-px">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`shrink-0 border-b-2 px-4 py-2 text-sm transition-colors ${
              tab === t.id
                ? 'border-accent text-accent'
                : 'border-transparent text-muted hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'reading' && (
          <div className="space-y-3">
            {readingQuery.isLoading && <p className="text-sm text-muted">Đang tải...</p>}
            {readingQuery.data?.items.length === 0 && (
              <p className="text-sm text-muted">Chưa có truyện đang đọc.</p>
            )}
            {readingQuery.data?.items.map((item) =>
              item.series ? (
                <ProgressCard
                  key={item.id}
                  series={item.series}
                  chapter={item.chapter}
                  percent={item.percent}
                />
              ) : null
            )}
          </div>
        )}

        {tab === 'favorites' && (
          <div className="grid gap-3 sm:grid-cols-2">
            {favoritesQuery.isLoading && <p className="text-sm text-muted">Đang tải...</p>}
            {favoritesQuery.data?.items.length === 0 && (
              <p className="text-sm text-muted">Chưa có truyện yêu thích.</p>
            )}
            {favoritesQuery.data?.items.map((item) => (
              <SeriesCardCompact key={item.id} series={item} />
            ))}
          </div>
        )}

        {tab === 'completed' && (
          <div className="grid gap-3 sm:grid-cols-2">
            {completedQuery.isLoading && <p className="text-sm text-muted">Đang tải...</p>}
            {completedQuery.data?.items.length === 0 && (
              <p className="text-sm text-muted">Chưa có truyện đã hoàn thành.</p>
            )}
            {completedQuery.data?.items.map((item) => (
              <SeriesCardCompact key={item.id} series={item} />
            ))}
          </div>
        )}

        {tab === 'downloads' && (
          <div className="rounded-lg bg-card/78 p-6 text-center ring-1 ring-border">
            <p className="font-medium">Sắp ra mắt</p>
            <p className="mt-1 text-sm text-muted">Tải offline qua PWA sẽ có trong bản cập nhật sau.</p>
          </div>
        )}
      </div>
    </PageTransition>
  )
}
