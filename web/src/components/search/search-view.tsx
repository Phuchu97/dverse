'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Clock, Search, X } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { SeriesCardTile } from '@/components/series/series-card'
import { PageTransition } from '@/lib/gsap/PageTransition'

const HISTORY_KEY = 'dverse-search-history'
const MAX_HISTORY = 10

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

export function SearchView({ initialQuery = '' }: { initialQuery?: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [q, setQ] = useState(initialQuery)
  const [debounced, setDebounced] = useState(initialQuery)
  const [history, setHistory] = useState<string[]>([])

  useEffect(() => {
    setHistory(loadHistory())
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(q)
      const url = q ? `/tim-kiem?q=${encodeURIComponent(q)}` : '/tim-kiem'
      if (searchParams.get('q') !== q) {
        router.replace(url, { scroll: false })
      }
      if (q.trim()) {
        saveHistory(q.trim())
        setHistory(loadHistory())
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [q, router, searchParams])

  const { data, isLoading } = useQuery({
    queryKey: ['search', debounced],
    queryFn: () => appApi.searchSeries({ q: debounced, limit: 24 }),
    enabled: debounced.length > 0,
  })

  const clearHistory = () => {
    localStorage.removeItem(HISTORY_KEY)
    setHistory([])
  }

  return (
    <PageTransition className="mx-auto w-full max-w-6xl px-4 py-6">
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm truyện, tác giả..."
          className="w-full rounded-xl border border-border bg-card/78 py-3 pl-11 pr-4 text-sm outline-none ring-accent focus:ring-1"
          autoFocus
        />
      </div>

      {!debounced && history.length > 0 && (
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm text-muted">
              <Clock className="h-3.5 w-3.5" /> Tìm kiếm gần đây
            </span>
            <button type="button" onClick={clearHistory} className="text-xs text-muted hover:text-accent">
              Xóa
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {history.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setQ(h)}
                className="flex items-center gap-1 rounded-full bg-card px-3 py-1 text-xs ring-1 ring-border hover:ring-accent/40"
              >
                {h}
                <X
                  className="h-3 w-3 text-muted"
                  onClick={(e) => {
                    e.stopPropagation()
                    const next = history.filter((x) => x !== h)
                    localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
                    setHistory(next)
                  }}
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {!debounced && history.length === 0 && (
        <p className="text-center text-sm text-muted">Nhập từ khóa để tìm kiếm</p>
      )}

      {isLoading && debounced && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-lg bg-card" />
          ))}
        </div>
      )}

      {data && (
        <>
          <p className="mb-4 text-sm text-muted">{data.total} kết quả</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {data.items.map((item) => (
              <SeriesCardTile key={item.id} series={item} />
            ))}
          </div>
        </>
      )}
    </PageTransition>
  )
}
