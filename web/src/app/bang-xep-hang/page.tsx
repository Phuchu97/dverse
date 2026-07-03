'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { appApi } from '@/lib/api/app'
import { SeriesCardTile } from '@/components/series/series-card'
import { PageTransition } from '@/lib/gsap/PageTransition'
import type { RankingType } from '@/lib/api/types'
import { cn } from '@/lib/utils'

const TABS: { id: RankingType; label: string }[] = [
  { id: 'views', label: 'Xem nhiều' },
  { id: 'rating', label: 'Đánh giá cao' },
  { id: 'new', label: 'Mới cập nhật' },
]

export default function RankingsPage() {
  const [type, setType] = useState<RankingType>('views')

  const { data, isLoading } = useQuery({
    queryKey: ['rankings', type],
    queryFn: () => appApi.rankings(type, 30),
  })

  return (
    <PageTransition className="mx-auto w-full max-w-6xl px-4 py-6">
      <h1 className="text-2xl font-bold">Bảng xếp hạng</h1>
      <p className="mt-1 text-sm text-muted">Top truyện theo lượt xem, đánh giá và cập nhật mới.</p>

      <div className="mt-6 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setType(t.id)}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm transition-colors',
              type === t.id ? 'bg-accent text-background' : 'bg-card text-muted ring-1 ring-border'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-lg bg-card" />
          ))}
        </div>
      )}

      {data && (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {data.items.map((item, i) => (
            <div key={item.id} className="relative">
              <span className="absolute -left-1 -top-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs font-bold text-background">
                {i + 1}
              </span>
              <SeriesCardTile series={item} />
            </div>
          ))}
        </div>
      )}

      <p className="mt-8 text-center text-sm text-muted">
        <Link href="/tim-kiem" className="text-accent hover:underline">
          Xem tất cả truyện →
        </Link>
      </p>
    </PageTransition>
  )
}
