'use client'

import Link from 'next/link'
import { ArrowUpRight, Clock } from 'lucide-react'
import { RevealSection } from '@/components/react-bits'
import { SeriesCardRail } from '@/components/series/series-card-rail'
import { btnGhostPill } from '@/lib/button-styles'
import { cn } from '@/lib/utils'
import type { SeriesCard } from '@/lib/api/types'

const UPCOMING_LIMIT = 10

type UpcomingSectionProps = {
  items: SeriesCard[]
}

export function UpcomingSection({ items }: UpcomingSectionProps) {
  const visible = items.slice(0, UPCOMING_LIMIT)
  if (visible.length === 0) return null

  return (
    <RevealSection className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
          <Clock
            className="h-[1.125rem] w-[1.125rem] fill-accent/30 text-accent sm:h-5 sm:w-5"
            strokeWidth={2}
          />
          <span className="text-accent">Sắp ra mắt</span>
        </h2>
        <Link
          href="/tim-kiem?status=upcoming"
          className={cn('group shrink-0', btnGhostPill)}
        >
          Xem tất cả
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            strokeWidth={1.5}
          />
        </Link>
      </div>

      <SeriesCardRail items={visible} blockId="trending" />
    </RevealSection>
  )
}
