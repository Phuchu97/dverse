'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  BookMarked,
  Bookmark,
  CheckCircle2,
  CloudDownload,
  Heart,
  Library,
} from 'lucide-react'
import { appApi, type LibraryTabId } from '@/lib/api/app'
import type { ReadingProgress, SeriesCard } from '@/lib/api/types'
import { SeriesCardCompact, SeriesCardTile } from '@/components/series/series-card'
import { CoverImage } from '@/components/ui/cover-image'
import { ListPagination } from '@/components/ui/list-pagination'
import { ProgressBar } from '@/components/ui/progress-bar'
import { seriesProgress, seriesProgressLabel } from '@/lib/progress'
import {
  ReadingProgressSkeleton,
  SeriesCompactGridSkeleton,
  SeriesGridSkeleton,
} from '@/components/ui/skeleton'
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
  { id: 'completed', label: 'Đã đọc hết' },
  { id: 'downloads', label: 'Tải về' },
] as const

type LibraryTab = (typeof tabs)[number]['id']
type DataLibraryTab = Exclude<LibraryTab, 'downloads'>

const defaultPages: Record<DataLibraryTab, number> = {
  reading: 1,
  following: 1,
  favorites: 1,
  completed: 1,
}

function isLibraryTab(value: string | null): value is LibraryTab {
  return tabs.some((t) => t.id === value)
}

function ProgressCard({ item }: { item: ReadingProgress }) {
  const series = item.series
  if (!series) return null

  const chapter = item.chapter
  // % HOÀN THÀNH CẢ BỘ, không phải vị trí trong chương đang đọc.
  const prog = seriesProgress(item.seriesProgress, item.percent)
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
        <ProgressBar value={prog.percent} label={`Đã đọc ${prog.percent}% bộ truyện`} />
        <p className="mt-1 text-right font-mono text-[10px] tabular-nums text-muted">
          {seriesProgressLabel(prog)}
        </p>
      </div>
    </Link>
  )
}

function SeriesGrid({ items }: { items: SeriesCard[] }) {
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
  const [pages, setPages] = useState(defaultPages)
  const isAuth = useIsAuthenticated()

  const dataTab = tab === 'downloads' ? null : tab
  const page = dataTab ? pages[dataTab] : 1

  useEffect(() => {
    if (isLibraryTab(tabParam) && tabParam !== tab) {
      setTab(tabParam)
    }
  }, [tabParam, tab])

  const selectTab = (next: LibraryTab) => {
    setTab(next)
    router.replace(`/thu-vien?tab=${next}`, { scroll: false })
  }

  const setPage = (next: number) => {
    if (!dataTab) return
    setPages((prev) => ({ ...prev, [dataTab]: next }))
  }

  const libraryQuery = useQuery({
    queryKey: ['library', dataTab, page, PAGE_SIZE],
    queryFn: () => appApi.listLibrary(dataTab as LibraryTabId, page, PAGE_SIZE),
    enabled: isAuth && dataTab !== null,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })

  const showSkeleton = libraryQuery.isLoading && !libraryQuery.data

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

      <div className="mt-6 min-h-[420px]">
        {tab === 'downloads' ? (
          <EmptyState
            icon={CloudDownload}
            title="Tải offline sắp ra mắt"
            description="Đọc không cần mạng qua PWA sẽ có trong bản cập nhật tới. Theo dõi truyện để nhận thông báo."
          />
        ) : showSkeleton ? (
          tab === 'reading' || tab === 'completed' ? (
            <ReadingProgressSkeleton count={PAGE_SIZE} />
          ) : tab === 'following' ? (
            <SeriesGridSkeleton
              count={PAGE_SIZE}
              className="lg:grid-cols-5"
              withMeta
            />
          ) : (
            <SeriesCompactGridSkeleton count={PAGE_SIZE} />
          )
        ) : libraryQuery.isError ? (
          <ErrorState
            onRetry={() => libraryQuery.refetch()}
            retrying={libraryQuery.isRefetching}
          />
        ) : tab === 'reading' ? (
          libraryQuery.data?.items.length === 0 ? (
            <EmptyState
              icon={BookMarked}
              title="Chưa có truyện đang đọc"
              description="Bắt đầu đọc một truyện — tiến độ sẽ tự lưu tại đây."
              action={{ label: 'Khám phá truyện', href: '/' }}
            />
          ) : (
            <>
              <div className="space-y-3">
                {((libraryQuery.data?.items ?? []) as ReadingProgress[]).map((item) => (
                  <ProgressCard key={item.id} item={item} />
                ))}
              </div>
              {libraryQuery.data && (
                <ListPagination
                  page={page}
                  pageSize={PAGE_SIZE}
                  total={libraryQuery.data.total}
                  onPageChange={setPage}
                />
              )}
            </>
          )
        ) : tab === 'following' ? (
          libraryQuery.data?.items.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="Chưa theo dõi truyện nào"
              description="Theo dõi truyện để nhận thông báo chương mới."
              action={{ label: 'Khám phá truyện', href: '/' }}
            />
          ) : (
            <>
              <SeriesGrid items={(libraryQuery.data?.items ?? []) as SeriesCard[]} />
              {libraryQuery.data && (
                <ListPagination
                  page={page}
                  pageSize={PAGE_SIZE}
                  total={libraryQuery.data.total}
                  onPageChange={setPage}
                />
              )}
            </>
          )
        ) : tab === 'favorites' ? (
          libraryQuery.data?.items.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="Chưa có truyện yêu thích"
              description="Nhấn nút yêu thích trên trang truyện để lưu vào đây."
              action={{ label: 'Tìm truyện hay', href: '/bang-xep-hang' }}
            />
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                {((libraryQuery.data?.items ?? []) as SeriesCard[]).map((item) => (
                  <SeriesCardCompact key={item.id} series={item} />
                ))}
              </div>
              {libraryQuery.data && (
                <ListPagination
                  page={page}
                  pageSize={PAGE_SIZE}
                  total={libraryQuery.data.total}
                  onPageChange={setPage}
                />
              )}
            </>
          )
        ) : libraryQuery.data?.items.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="Chưa đọc hết truyện nào"
            description="Đọc hết mọi chương đã xuất bản của một truyện để nó xuất hiện tại đây."
          />
        ) : (
          <>
            {/* Cùng shape với tab Đang đọc: backend trả tiến độ theo bộ, không
                phải series card, nên tái dùng ProgressCard. */}
            <div className="space-y-3">
              {((libraryQuery.data?.items ?? []) as ReadingProgress[]).map((item) => (
                <ProgressCard key={item.id} item={item} />
              ))}
            </div>
            {libraryQuery.data && (
              <ListPagination
                page={page}
                pageSize={PAGE_SIZE}
                total={libraryQuery.data.total}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </div>
    </PageTransition>
  )
}
