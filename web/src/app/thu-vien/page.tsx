'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  BookMarked,
  Bookmark,
  CheckCircle2,
  CloudDownload,
  Heart,
  Library,
} from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { SeriesCardCompact, SeriesCardTile } from '@/components/series/series-card'
import { CoverImage } from '@/components/ui/cover-image'
import { ListPagination } from '@/components/ui/list-pagination'
import { ListRowSkeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { CONTENT_SHELL } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { useIsAuthenticated } from '@/stores/auth-store'

const PAGE_SIZE = 10

const tabs = [
  { id: 'reading', label: 'Đang đọc' },
  { id: 'following', label: 'Đang theo dõi' },
  { id: 'favorites', label: 'Yêu thích' },
  { id: 'completed', label: 'Hoàn thành' },
  { id: 'downloads', label: 'Tải về' },
] as const

type LibraryTab = (typeof tabs)[number]['id']

function isLibraryTab(value: string | null): value is LibraryTab {
  return tabs.some((t) => t.id === value)
}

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

function SeriesGrid({ items }: { items: import('@/lib/api/types').SeriesCard[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {items.map((item, i) => (
        <SeriesCardTile
          key={item.id}
          series={item}
          priority={i < 5}
          blockId="following"
        />
      ))}
    </div>
  )
}

export default function LibraryPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tabParam = searchParams.get('tab')
  const initialTab = isLibraryTab(tabParam) ? tabParam : 'reading'

  const [tab, setTab] = useState<LibraryTab>(initialTab)
  const [page, setPage] = useState(1)
  const isAuth = useIsAuthenticated()

  useEffect(() => {
    if (isLibraryTab(tabParam) && tabParam !== tab) {
      setTab(tabParam)
      setPage(1)
    }
  }, [tabParam, tab])

  const selectTab = (next: LibraryTab) => {
    setTab(next)
    setPage(1)
    router.replace(`/thu-vien?tab=${next}`, { scroll: false })
  }

  const readingQuery = useQuery({
    queryKey: ['library-reading', page, PAGE_SIZE],
    queryFn: () => appApi.listReading(page, PAGE_SIZE),
    enabled: isAuth && tab === 'reading',
  })

  const followingQuery = useQuery({
    queryKey: ['library-following', page, PAGE_SIZE],
    queryFn: () => appApi.listFollowing(page, PAGE_SIZE),
    enabled: isAuth && tab === 'following',
  })

  const favoritesQuery = useQuery({
    queryKey: ['library-favorites', page, PAGE_SIZE],
    queryFn: () => appApi.listFavorites(page, PAGE_SIZE),
    enabled: isAuth && tab === 'favorites',
  })

  const completedQuery = useQuery({
    queryKey: ['library-completed', page, PAGE_SIZE],
    queryFn: () => appApi.listCompleted(page, PAGE_SIZE),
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
            onClick={() => selectTab(t.id)}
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
          <>
            <div className="space-y-3">
              {readingQuery.isLoading && <ListRowSkeleton count={PAGE_SIZE} />}
              {readingQuery.isError && (
                <ErrorState
                  onRetry={() => readingQuery.refetch()}
                  retrying={readingQuery.isRefetching}
                />
              )}
              {readingQuery.data?.items.length === 0 && !readingQuery.isLoading && (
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
            {readingQuery.data && (
              <ListPagination
                page={page}
                pageSize={PAGE_SIZE}
                total={readingQuery.data.total}
                onPageChange={setPage}
              />
            )}
          </>
        )}

        {tab === 'following' && (
          <>
            {followingQuery.isLoading && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {Array.from({ length: PAGE_SIZE }).map((_, i) => (
                  <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-foreground/[0.06]" />
                ))}
              </div>
            )}
            {followingQuery.isError && (
              <ErrorState
                onRetry={() => followingQuery.refetch()}
                retrying={followingQuery.isRefetching}
              />
            )}
            {followingQuery.data?.items.length === 0 && !followingQuery.isLoading && (
              <EmptyState
                icon={Bookmark}
                title="Chưa theo dõi truyện nào"
                description="Theo dõi truyện để nhận thông báo chương mới."
                action={{ label: 'Khám phá truyện', href: '/' }}
              />
            )}
            {followingQuery.data && followingQuery.data.items.length > 0 && (
              <SeriesGrid items={followingQuery.data.items} />
            )}
            {followingQuery.data && (
              <ListPagination
                page={page}
                pageSize={PAGE_SIZE}
                total={followingQuery.data.total}
                onPageChange={setPage}
              />
            )}
          </>
        )}

        {tab === 'favorites' && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {favoritesQuery.isLoading && (
                <div className="sm:col-span-2">
                  <ListRowSkeleton count={PAGE_SIZE} />
                </div>
              )}
              {favoritesQuery.isError && (
                <ErrorState
                  className="sm:col-span-2"
                  onRetry={() => favoritesQuery.refetch()}
                  retrying={favoritesQuery.isRefetching}
                />
              )}
              {favoritesQuery.data?.items.length === 0 && !favoritesQuery.isLoading && (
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
            {favoritesQuery.data && (
              <ListPagination
                page={page}
                pageSize={PAGE_SIZE}
                total={favoritesQuery.data.total}
                onPageChange={setPage}
              />
            )}
          </>
        )}

        {tab === 'completed' && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {completedQuery.isLoading && (
                <div className="sm:col-span-2">
                  <ListRowSkeleton count={PAGE_SIZE} />
                </div>
              )}
              {completedQuery.isError && (
                <ErrorState
                  className="sm:col-span-2"
                  onRetry={() => completedQuery.refetch()}
                  retrying={completedQuery.isRefetching}
                />
              )}
              {completedQuery.data?.items.length === 0 && !completedQuery.isLoading && (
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
            {completedQuery.data && (
              <ListPagination
                page={page}
                pageSize={PAGE_SIZE}
                total={completedQuery.data.total}
                onPageChange={setPage}
              />
            )}
          </>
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
