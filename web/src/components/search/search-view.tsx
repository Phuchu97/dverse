'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Clock, Search, SearchX, X } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { SeriesCardTile } from '@/components/series/series-card'
import { SeriesGridSkeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { CONTENT_SHELL } from '@/lib/layout'
import { PAGE_SEARCH_INPUT_ID } from '@/lib/search'
import { useHydrated } from '@/lib/hooks/use-hydrated'
import { cn } from '@/lib/utils'

const HISTORY_KEY = 'dverse-search-history'
const MAX_HISTORY = 10

const FORMAT_OPTIONS = [
  { value: '', label: 'Tất cả' },
  { value: 'manga', label: 'Manga' },
  { value: 'light_novel', label: 'Light Novel' },
] as const

function loadHistory(): string[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')
  } catch {
    return []
  }
}

function saveHistory(q: string) {
  if (!q.trim()) return
  const prev = loadHistory().filter((h) => h !== q)
  localStorage.setItem(HISTORY_KEY, JSON.stringify([q, ...prev].slice(0, MAX_HISTORY)))
}

function normalizeFormat(format: string) {
  if (format === 'comic' || format === 'webtoon') return 'manga'
  if (format === 'text' || format === 'novel') return 'light_novel'
  return format
}

/** Webtoon-style text tab rail — ALL / ORIGINALS / … */
function FilterTabBar({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
  className?: string
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'flex gap-5 overflow-x-auto py-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-7',
        className
      )}
    >
      {options.map((opt) => {
        const active = value === opt.value
        return (
          <button
            key={opt.value || 'all'}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors duration-200 active:scale-[0.98] sm:text-xs',
              active ? 'text-foreground' : 'text-muted/55 hover:text-muted'
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

export function SearchView({
  initialQuery = '',
  initialFormat = '',
  initialGenreId = '',
  initialStatus = '',
}: {
  initialQuery?: string
  initialFormat?: string
  initialGenreId?: string
  initialStatus?: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const hydrated = useHydrated()
  const [q, setQ] = useState(initialQuery)
  const [debounced, setDebounced] = useState(initialQuery)
  /** Always read format from URL — frozen useState caused Light Novel → manga overwrite */
  const format = normalizeFormat(searchParams.get('format') ?? initialFormat)
  const genreId = searchParams.get('genreId') ?? initialGenreId
  const status = searchParams.get('status') ?? initialStatus
  const [historyState, setHistory] = useState<string[]>(loadHistory)
  const history = hydrated ? historyState : []

  const { data: genres = [] } = useQuery({
    queryKey: ['genres'],
    queryFn: () => appApi.listGenres(),
    staleTime: 5 * 60 * 1000,
  })
  const genreName = genres.find((g) => g.id === genreId)?.name

  const genreOptions = [
    { value: '', label: 'Tất cả' },
    ...genres.map((g) => ({ value: g.id, label: g.name })),
  ]

  const pushFilters = (patch: { format?: string; genreId?: string }) => {
    const params = new URLSearchParams()
    const nextFormat = Object.prototype.hasOwnProperty.call(patch, 'format')
      ? (patch.format ?? '')
      : format
    const nextGenreId = Object.prototype.hasOwnProperty.call(patch, 'genreId')
      ? (patch.genreId ?? '')
      : genreId
    if (q) params.set('q', q)
    if (nextGenreId) params.set('genreId', nextGenreId)
    if (nextFormat) params.set('format', nextFormat)
    if (status) params.set('status', status)
    const qs = params.toString()
    router.replace(qs ? `/tim-kiem?${qs}` : '/tim-kiem', { scroll: false })
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(q)
      const params = new URLSearchParams()
      if (q) params.set('q', q)
      if (genreId) params.set('genreId', genreId)
      if (format) params.set('format', format)
      if (status) params.set('status', status)
      const next = params.toString()
      const nextUrl = next ? `/tim-kiem?${next}` : '/tim-kiem'
      const current = searchParams.toString()
      if (current !== next) {
        router.replace(nextUrl, { scroll: false })
      }
      if (q.trim()) {
        saveHistory(q.trim())
        setHistory(loadHistory())
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [q, router, searchParams, genreId, format, status])

  const hasQuery = debounced.length > 0
  const hasFilters = Boolean(format || genreId || status === 'upcoming')

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['search', debounced, format, genreId, status],
    queryFn: () =>
      appApi.searchSeries({
        q: debounced || undefined,
        format: format || undefined,
        genreId: genreId || undefined,
        status: status === 'upcoming' ? 'upcoming' : undefined,
        sort: hasQuery ? undefined : 'newest',
        limit: 24,
      }),
  })

  const clearHistory = () => {
    localStorage.removeItem(HISTORY_KEY)
    setHistory([])
  }

  return (
    <PageTransition
      className={cn(
        CONTENT_SHELL,
        'flex min-h-[calc(100dvh-var(--header-height)-12rem)] flex-1 flex-col py-6 lg:min-h-[calc(100dvh-var(--header-height)-14rem)]'
      )}
    >
      <div className="relative mb-3 shrink-0">
        <Search
          className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          strokeWidth={1.5}
        />
        <input
          id={PAGE_SEARCH_INPUT_ID}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm truyện, tác giả..."
          aria-label="Tìm truyện, tác giả"
          className="w-full rounded-xl border border-border bg-card/78 py-3 pl-11 pr-4 text-sm outline-none transition-shadow duration-300 focus:ring-2 focus:ring-accent/50"
        />
      </div>

      <div className="mb-5 shrink-0 border-y border-border/50">
        <FilterTabBar
          label="Định dạng"
          value={format}
          options={[...FORMAT_OPTIONS]}
          onChange={(value) => pushFilters({ format: value })}
          className="border-b border-border/50"
        />
        <FilterTabBar
          label="Thể loại"
          value={genreId}
          options={genreOptions}
          onChange={(value) => pushFilters({ genreId: value })}
        />
      </div>

      {data != null && !isLoading && !isError && (
        <p className="mb-4 shrink-0 text-sm text-muted">
          <span className="font-mono text-base font-semibold tabular-nums text-accent">
            {data.total}
          </span>{' '}
          <span className="text-muted">kết quả</span>
        </p>
      )}

      {!debounced && history.length > 0 && (
        <div className="mb-6 shrink-0">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm text-muted">
              <Clock className="h-3.5 w-3.5" strokeWidth={1.5} /> Tìm kiếm gần đây
            </span>
            <button
              type="button"
              onClick={clearHistory}
              className="text-xs text-muted transition-colors hover:text-accent"
            >
              Xóa tất cả
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {history.map((h) => (
              <span
                key={h}
                className="group inline-flex items-center gap-1 rounded-full bg-card py-1 pl-3 pr-1.5 text-xs ring-1 ring-border transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:ring-accent/40"
              >
                <button
                  type="button"
                  onClick={() => setQ(h)}
                  className="transition-colors group-hover:text-accent"
                >
                  {h}
                </button>
                <button
                  type="button"
                  aria-label={`Xóa "${h}" khỏi lịch sử`}
                  onClick={() => {
                    const next = history.filter((x) => x !== h)
                    localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
                    setHistory(next)
                  }}
                  className="flex h-5 w-5 items-center justify-center rounded-full text-muted transition-all duration-200 hover:bg-foreground/[0.06] hover:text-foreground active:scale-90"
                >
                  <X className="h-3 w-3" strokeWidth={1.5} />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex min-h-[28rem] flex-1 flex-col sm:min-h-[32rem]">
        {/* Khớp grid kết quả thật bên dưới: 5 cột từ lg, card có hàng meta. */}
        {isLoading && (
          <SeriesGridSkeleton count={10} className="lg:grid-cols-5" withMeta />
        )}

        {isError && (
          <ErrorState
            title="Không tìm kiếm được"
            onRetry={() => refetch()}
            retrying={isRefetching}
            className="flex-1 justify-center"
          />
        )}

        {data && data.items.length === 0 && (
          <EmptyState
            icon={SearchX}
            title={
              hasQuery
                ? `Không có kết quả cho "${debounced}"`
                : genreName
                  ? `Chưa có truyện thể loại "${genreName}"`
                  : hasFilters
                    ? 'Không có kết quả'
                    : 'Chưa có truyện'
            }
            description="Thử từ khóa khác, chọn thể loại khác, hoặc xem bảng xếp hạng."
            action={{ label: 'Xem bảng xếp hạng', href: '/bang-xep-hang' }}
            className="flex-1 justify-center"
          />
        )}

        {data && data.items.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {data.items.map((item, i) => (
              <SeriesCardTile
                key={item.id}
                series={item}
                priority={i < 5}
                blockId="rating"
              />
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  )
}
