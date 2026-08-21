'use client'

import Link from 'next/link'
import { Clock } from 'lucide-react'
import { RevealSection } from '@/components/react-bits'
import { SectionHeading } from '@/components/series/section-heading'
import { CoverImage } from '@/components/ui/cover-image'
import { cn } from '@/lib/utils'
import type { SeriesCard } from '@/lib/api/types'

const UPCOMING_LIMIT = 10

type UpcomingSectionProps = {
  items: SeriesCard[]
}

function UpcomingTeaserCard({ series }: { series: SeriesCard }) {
  return (
    <Link
      href={`/truyen/${series.slug}`}
      className="group w-[42vw] max-w-[168px] shrink-0 snap-start sm:w-[36vw] sm:max-w-[180px] lg:w-auto lg:max-w-none"
    >
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl ring-1 ring-border/35">
        <CoverImage
          src={series.thumbnailUrl}
          alt={series.titleVn}
          fill
          className="object-cover brightness-[0.72] saturate-[0.75] transition-all duration-500 group-hover:brightness-90 group-hover:saturate-100 group-hover:scale-[1.03]"
          sizes="168px"
        />
        {/* Center clock overlay — ref 06 */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/25">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
            <Clock className="h-4 w-4 text-white" strokeWidth={1.5} />
          </span>
          <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-white">
            Sắp ra mắt
          </span>
        </div>
      </div>
      <p className="mt-2.5 line-clamp-2 px-0.5 text-sm font-semibold leading-snug tracking-tight group-hover:text-accent">
        {series.titleVn}
      </p>
      {series.author && (
        <p className="mt-0.5 line-clamp-1 px-0.5 text-[11px] text-muted">{series.author}</p>
      )}
    </Link>
  )
}

export function UpcomingSection({ items }: UpcomingSectionProps) {
  const visible = items.slice(0, UPCOMING_LIMIT)
  if (visible.length === 0) return null

  return (
    <RevealSection>
      <div className="rounded-[1.75rem] bg-foreground/[0.025] p-1.5 ring-1 ring-border/35 sm:p-2">
        <div className="rounded-[calc(1.75rem-0.375rem)] bg-accent/[0.06] p-5 ring-1 ring-accent/10 sm:p-6 dark:bg-accent/[0.08]">
          <SectionHeading
            title="Sắp ra mắt"
            description="Những tựa sắp phát hành — theo dõi để không bỏ lỡ chương đầu."
            icon={Clock}
            iconClassName="text-accent"
            titleClassName="text-foreground"
            href="/tim-kiem?status=upcoming"
          />

          <div
            className={cn(
              'mt-5 flex gap-4 overflow-x-auto overscroll-x-contain pb-1 snap-x snap-mandatory scroll-smooth touch-pan-x',
              '[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
              'max-lg:-mx-1 max-lg:px-1',
              'lg:grid lg:grid-cols-5 lg:overflow-visible lg:snap-none lg:pb-0 lg:mx-0 lg:px-0'
            )}
          >
            {visible.map((item) => (
              <UpcomingTeaserCard key={item.id} series={item} />
            ))}
          </div>
        </div>
      </div>
    </RevealSection>
  )
}
