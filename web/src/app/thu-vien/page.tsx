'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { BookMarked, CheckCircle2, CloudDownload, Heart, Library } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { SeriesCardCompact } from '@/components/series/series-card'
import { CoverImage } from '@/components/ui/cover-image'
import { ListRowSkeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { CONTENT_SHELL } from '@/lib/layout'
import { cn } from '@/lib/utils'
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
      className="block rounded-lg bg-card/78 p-3 ring-1 ring-border/50 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:ring-accent/30 active:scale-[0.99]"
    >
      <div className="flex gap-3">
        <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-md">
          <CoverImage
            src={series.thumbnailUrl}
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
            className="h-full rounded-full bg-btn-primary transition-all"
            style={{ width: `${Math.min(100, percent)}%` }}
          />
        </div>
        <p className="mt-1 text-right font-mono text-[10px] tabular-nums text-muted">
          {Math.round(percent)}%
        </p>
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
      <PageTransition className={cn(CONTENT_SHELL, 'flex flex-1 items-center py-16')}>
        <EmptyState
          icon={Library}
          title="Thư viện cá nhân"
          description="Đăng nhập để xem truyện đang đọc, yêu thích và đã hoàn thành — đồng bộ trên mọi thiết bị."
          action={{ label: 'Đăng nhập', href: '/dang-nhap' }}
          className="w-full"
        />
      </PageTransition>
    )
  }

  return (
    <PageTransition className={cn(CONTENT_SHELL, 'py-6')}>
      <h1 className="text-2xl font-bold tracking-tight">Thư viện</h1>

      <div
        className="mt-6 flex gap-2 overflow-x-auto border-b border-border pb-px"
        role="tablist"
        aria-label="Danh mục thư viện"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'shrink-0 border-b-2 px-4 py-2 text-sm transition-colors duration-300',
              tab === t.id
                ? 'border-accent text-accent'
                : 'border-transparent text-muted hover:text-foreground'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'reading' && (
          <div className="space-y-3">
            {readingQuery.isLoading && <ListRowSkeleton count={4} />}
            {readingQuery.isError && (
              <ErrorState
                onRetry={() => readingQuery.refetch()}
                retrying={readingQuery.isRefetching}
              />
            )}
            {readingQuery.data?.items.length === 0 && (
              <EmptyState
                icon={BookMarked}
                title="Chưa có truyện đang đọc"
                description="Bắt đầu đọc một truyện — tiến độ sẽ tự lưu tại đây."
                action={{ label: 'Khám phá truyện', href: '/' }}
              />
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
            {favoritesQuery.isLoading && (
              <div className="sm:col-span-2">
                <ListRowSkeleton count={4} />
              </div>
            )}
            {favoritesQuery.isError && (
              <ErrorState
                className="sm:col-span-2"
                onRetry={() => favoritesQuery.refetch()}
                retrying={favoritesQuery.isRefetching}
              />
            )}
            {favoritesQuery.data?.items.length === 0 && (
              <EmptyState
                icon={Heart}
                title="Chưa có truyện yêu thích"
                description="Nhấn nút yêu thích trên trang truyện để lưu vào đây."
                action={{ label: 'Tìm truyện hay', href: '/bang-xep-hang' }}
                className="sm:col-span-2"
              />
            )}
            {favoritesQuery.data?.items.map((item) => (
              <SeriesCardCompact key={item.id} series={item} />
            ))}
          </div>
        )}

        {tab === 'completed' && (
          <div className="grid gap-3 sm:grid-cols-2">
            {completedQuery.isLoading && (
              <div className="sm:col-span-2">
                <ListRowSkeleton count={4} />
              </div>
            )}
            {completedQuery.isError && (
              <ErrorState
                className="sm:col-span-2"
                onRetry={() => completedQuery.refetch()}
                retrying={completedQuery.isRefetching}
              />
            )}
            {completedQuery.data?.items.length === 0 && (
              <EmptyState
                icon={CheckCircle2}
                title="Chưa hoàn thành truyện nào"
                description="Đọc hết chương cuối của một truyện để nó xuất hiện tại đây."
                className="sm:col-span-2"
              />
            )}
            {completedQuery.data?.items.map((item) => (
              <SeriesCardCompact key={item.id} series={item} />
            ))}
          </div>
        )}

        {tab === 'downloads' && (
          <EmptyState
            icon={CloudDownload}
            title="Tải offline sắp ra mắt"
            description="Đọc không cần mạng qua PWA sẽ có trong bản cập nhật tới. Theo dõi truyện để nhận thông báo."
          />
        )}
      </div>
    </PageTransition>
  )
}
