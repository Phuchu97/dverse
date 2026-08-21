'use client'

import Link from 'next/link'
import { ChevronDown, Star } from 'lucide-react'
import { CoverImage } from '@/components/ui/cover-image'
import { resolveSeriesRating } from '@/components/ui/star-rating'
import {
  cn,
  formatGenreLabels,
  formatTimeAgoVi,
  formatViewCount,
} from '@/lib/utils'
import type { RankingType, SeriesCard } from '@/lib/api/types'

type RankingCascadeTableProps = {
  items: SeriesCard[]
  rankingType: RankingType
  /** Absolute rank of first row (usually 9) */
  startRank?: number
  className?: string
}

type ColKey = 'views' | 'ratings' | 'score' | 'updated'

function activeCol(type: RankingType): ColKey {
  if (type === 'rating') return 'score'
  if (type === 'new') return 'updated'
  return 'views'
}

function HeaderCell({
  label,
  col,
  active,
  align = 'left',
}: {
  label: string
  col: ColKey | 'rank' | 'title' | 'genres'
  active: boolean
  align?: 'left' | 'right'
}) {
  const isSortable = col === 'views' || col === 'ratings' || col === 'score' || col === 'updated'
  return (
    <th
      scope="col"
      className={cn(
        'whitespace-nowrap px-3 py-3.5 text-[10px] font-semibold uppercase tracking-[0.14em]',
        align === 'right' ? 'text-right' : 'text-left',
        active && isSortable ? 'text-[#5eeaf0]' : 'text-white/40'
      )}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {active && isSortable ? (
          <ChevronDown className="h-3 w-3" strokeWidth={2.5} aria-hidden />
        ) : null}
      </span>
    </th>
  )
}

/** Concept D: detailed ranking ledger from rank 9+ */
export function RankingCascadeTable({
  items,
  rankingType,
  startRank = 9,
  className,
}: RankingCascadeTableProps) {
  if (items.length === 0) return null

  const active = activeCol(rankingType)

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl bg-white/[0.035] ring-1 ring-white/[0.08]',
        className
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.06]">
              <HeaderCell label="Hạng" col="rank" active={false} />
              <HeaderCell label="Truyện" col="title" active={false} />
              <HeaderCell label="Thể loại" col="genres" active={false} />
              <HeaderCell
                label="Lượt xem"
                col="views"
                active={active === 'views'}
                align="right"
              />
              <HeaderCell
                label="Lượt đánh giá"
                col="ratings"
                active={active === 'ratings'}
                align="right"
              />
              <HeaderCell
                label="Điểm trung bình"
                col="score"
                active={active === 'score'}
                align="right"
              />
              <HeaderCell
                label="Cập nhật mới nhất"
                col="updated"
                active={active === 'updated'}
                align="right"
              />
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => {
              const rank = startRank + i
              const genres = formatGenreLabels(item.genres, 3)
              const rating = resolveSeriesRating(item)
              const viewsActive = active === 'views'
              const scoreActive = active === 'score'
              const ratingsActive = active === 'ratings'
              const updatedActive = active === 'updated'

              return (
                <tr
                  key={item.id}
                  className="border-b border-white/[0.045] transition-colors last:border-b-0 hover:bg-white/[0.03]"
                >
                  <td className="px-3 py-3.5 align-middle">
                    <span className="font-mono text-base font-bold tabular-nums text-[#5eeaf0]">
                      {rank}
                    </span>
                  </td>
                  <td className="px-3 py-3.5 align-middle">
                    <Link
                      href={`/truyen/${item.slug}`}
                      className="group flex max-w-[220px] items-center gap-3 sm:max-w-[280px]"
                    >
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md ring-1 ring-white/10">
                        <CoverImage
                          src={item.thumbnailUrl}
                          alt={item.titleVn}
                          fill
                          sizes="44px"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <span className="line-clamp-2 text-sm font-semibold leading-snug text-white transition-colors group-hover:text-[#7ee7ef]">
                        {item.titleVn}
                      </span>
                    </Link>
                  </td>
                  <td className="max-w-[160px] px-3 py-3.5 align-middle">
                    <span className="line-clamp-2 text-xs text-white/45">
                      {genres || '—'}
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-right align-middle">
                    <span
                      className={cn(
                        'font-mono text-sm font-semibold tabular-nums',
                        viewsActive ? 'text-[#5eeaf0]' : 'text-white/80'
                      )}
                    >
                      {formatViewCount(item.viewCount ?? 0)}
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-right align-middle">
                    <span
                      className={cn(
                        'font-mono text-sm tabular-nums',
                        ratingsActive ? 'text-[#5eeaf0]' : 'text-white/70'
                      )}
                    >
                      {formatViewCount(item.ratingCount ?? 0)}
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-right align-middle">
                    <span
                      className={cn(
                        'inline-flex items-center justify-end gap-1 font-mono text-sm tabular-nums',
                        scoreActive ? 'text-[#5eeaf0]' : 'text-white/85'
                      )}
                    >
                      {rating > 0 ? rating.toFixed(1) : '—'}
                      <Star
                        className="h-3 w-3 fill-[#e8c547] text-[#e8c547]"
                        strokeWidth={0}
                        aria-hidden
                      />
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-right align-middle">
                    <span
                      className={cn(
                        'text-xs italic',
                        updatedActive ? 'text-[#5eeaf0]' : 'text-white/45'
                      )}
                    >
                      {formatTimeAgoVi(item.updatedAt)}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
