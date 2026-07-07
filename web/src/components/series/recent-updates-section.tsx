'use client'

import Link from 'next/link'
import { ArrowUpRight, Flame } from 'lucide-react'
import { RevealSection } from '@/components/react-bits'
import { SeriesCardTile } from '@/components/series/series-card'
import { btnGhostPill, btnPrimaryFull } from '@/lib/button-styles'
import { cn } from '@/lib/utils'
import type { SeriesCard } from '@/lib/api/types'

const HOT_LIMIT = 10

type RecentUpdatesSectionProps = {
  items: SeriesCard[]
}

export function RecentUpdatesSection({ items }: RecentUpdatesSectionProps) {
  const visible = items.slice(0, HOT_LIMIT)
  if (visible.length === 0) return null

  return (
    <RevealSection className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
          <Flame
            className="h-[1.125rem] w-[1.125rem] fill-orange-500/35 text-orange-500 sm:h-5 sm:w-5"
            strokeWidth={2}
          />
          <span className="text-orange-500">Đang hot</span>
        </h2>
        <Link
          href="/bang-xep-hang?type=favorites"
          className={cn('group shrink-0', btnGhostPill)}
        >
          Xem tất cả
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            strokeWidth={1.5}
          />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {visible.map((item, i) => (
          <SeriesCardTile
            key={item.id}
            series={item}
            priority={i < 5}
            blockId="trending"
          />
        ))}
      </div>
    </RevealSection>
  )
}

/** CTA thư viện — sidebar desktop + mobile strip */
export function LibrarySidebarCta({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-2xl bg-foreground/[0.03] p-1.5 ring-1 ring-border/40',
        className
      )}
    >
      <div className="rounded-[calc(var(--radius-2xl)-0.375rem)] bg-card/70 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
          Thư viện cá nhân
        </p>
        <h3 className="mt-1.5 text-sm font-semibold leading-snug tracking-tight">
          Lưu tiến độ, theo dõi truyện yêu thích
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-muted">
          Đăng nhập để đồng bộ lịch sử đọc và nhận thông báo chương mới.
        </p>
        <Link href="/dang-nhap" className={cn('group mt-4 w-full', btnPrimaryFull)}>
          Bắt đầu ngay
        </Link>
      </div>
    </div>
  )
}
