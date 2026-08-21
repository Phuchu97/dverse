'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { Eye, Star, Trophy } from 'lucide-react'
import { Source_Serif_4 } from 'next/font/google'
import { appApi } from '@/lib/api/app'
import { RankingCascadeStage } from '@/components/series/ranking-cascade-stage'
import { RankingCascadeTable } from '@/components/series/ranking-cascade-table'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { RevealSection } from '@/components/react-bits'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { CONTENT_SHELL } from '@/lib/layout'
import type { RankingType } from '@/lib/api/types'
import { cn } from '@/lib/utils'

const rankingSerif = Source_Serif_4({
  weight: ['600', '700'],
  subsets: ['latin', 'vietnamese'],
  display: 'swap',
})

const TABS: {
  id: RankingType
  label: string
  icon: typeof Eye
}[] = [
  { id: 'views', label: 'Lượt xem', icon: Eye },
  { id: 'rating', label: 'Lượt đánh giá', icon: Star },
]

function parseRankingType(value: string | null): RankingType {
  if (value === 'views' || value === 'rating') return value
  return 'views'
}

function RankingsSkeleton() {
  return (
    <div className="mt-10 space-y-8">
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="flex items-end justify-center gap-5">
          <Skeleton className="aspect-[3/4] w-28 rounded-[1.35rem] bg-white/10" />
          <Skeleton className="aspect-[3/4] w-40 -translate-y-4 rounded-[1.5rem] bg-white/10" />
          <Skeleton className="aspect-[3/4] w-28 rounded-[1.35rem] bg-white/10" />
        </div>
        <Skeleton className="min-h-[280px] rounded-2xl bg-white/10" />
      </div>
      <Skeleton className="h-72 rounded-2xl bg-white/10" />
    </div>
  )
}

export default function RankingsPage() {
  const searchParams = useSearchParams()
  const [type, setType] = useState<RankingType>(() =>
    parseRankingType(searchParams.get('type'))
  )

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['rankings', type],
    queryFn: () => appApi.rankings(type, 30),
  })

  const items = data?.items ?? []
  const tableItems = items.slice(8)

  return (
    <PageTransition className="relative left-1/2 w-screen max-w-[100vw] -translate-x-1/2">
      {/* Concept D — dark cascade stage (page content only; navbar untouched) */}
      <div className="relative isolate overflow-hiddentext-white">

        <div className={cn(CONTENT_SHELL, 'relative z-[1] py-8 sm:py-10')}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#5eeaf0]">
                Bảng xếp hạng
              </p>
              <h1
                className={cn(
                  rankingSerif.className,
                  'mt-2 text-[2rem] font-semibold leading-[1.15] tracking-tight text-white sm:text-[2.5rem]'
                )}
              >
                Top truyện{' '}
                <span className="relative inline-block">
                  DVERSE
                  <svg
                    aria-hidden
                    className="absolute -bottom-1 left-0 h-2.5 w-full text-[#5eeaf0]"
                    viewBox="0 0 120 10"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M2 7 C 28 2, 52 9, 78 4 S 110 8, 118 5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>
            </div>

            <div
              className="flex flex-wrap gap-2"
              role="tablist"
              aria-label="Loại xếp hạng"
            >
              {TABS.map((t) => {
                const Icon = t.icon
                const active = type === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setType(t.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]',
                      active
                        ? 'bg-[#5eeaf0]/10 text-[#5eeaf0] shadow-[0_0_24px_-6px_rgba(94,234,240,0.65)] ring-1 ring-[#5eeaf0]/80'
                        : 'bg-transparent text-white/55 ring-1 ring-white/15 hover:text-white hover:ring-white/30'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
                    {t.label}
                  </button>
                )
              })}
            </div>
          </div>

          {isLoading && <RankingsSkeleton />}

          {isError && (
            <ErrorState
              className="mt-10 bg-white/[0.04] ring-white/10 [&_h3]:text-white [&_p]:text-white/55"
              title="Không tải được bảng xếp hạng"
              onRetry={() => refetch()}
              retrying={isRefetching}
            />
          )}

          {!isLoading && !isError && items.length === 0 && (
            <EmptyState
              icon={Trophy}
              title="Chưa có dữ liệu xếp hạng"
              description="Bảng xếp hạng sẽ xuất hiện khi có đủ dữ liệu lượt đọc."
              action={{ label: 'Khám phá truyện', href: '/tim-kiem' }}
              className="mt-10 bg-white/[0.04] ring-white/10 [&_h3]:text-white [&_p]:text-white/55"
            />
          )}

          {!isLoading && items.length > 0 && (
            <>
              <RevealSection className="mt-10 sm:mt-12">
                <RankingCascadeStage items={items.slice(0, 8)} rankingType={type} />
              </RevealSection>

              {tableItems.length > 0 && (
                <RevealSection className="mt-8 sm:mt-10">
                  <RankingCascadeTable
                    items={tableItems}
                    rankingType={type}
                    startRank={9}
                  />
                </RevealSection>
              )}
            </>
          )}

          <p className="mt-10 pb-4 text-center text-sm text-white/45">
            <Link
              href="/tim-kiem"
              className="text-[#5eeaf0] transition-colors hover:text-[#7ee7ef]"
            >
              Xem tất cả truyện →
            </Link>
          </p>
        </div>
      </div>
    </PageTransition>
  )
}
