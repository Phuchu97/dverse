'use client'

import Link from 'next/link'
import Image from 'next/image'
import { resolveMediaUrl } from '@/lib/api/client'
import type { SeriesCard } from '@/lib/api/types'

type HeroBannerProps = {
  items?: SeriesCard[]
}

export function HeroBanner({ items = [] }: HeroBannerProps) {
  const featured = items[0]
  if (!featured) return null

  return (
    <Link
      href={`/truyen/${featured.slug}`}
      className="group relative block overflow-hidden rounded-2xl bg-card ring-1 ring-border/50"
    >
      <div className="relative aspect-[21/9] min-h-[160px] w-full sm:min-h-[200px]">
        <Image
          src={resolveMediaUrl(featured.thumbnailUrl)}
          alt={featured.titleVn}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-[1.02]"
          priority
          sizes="(max-width: 768px) 100vw, 1200px"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/40 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
          <span className="text-xs font-mono uppercase tracking-wider text-accent">Nổi bật</span>
          <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{featured.titleVn}</h2>
          {featured.author && (
            <p className="mt-1 text-sm text-muted">{featured.author}</p>
          )}
          {featured.latestChapter && (
            <p className="mt-2 text-xs text-accent">
              Chương {featured.latestChapter.chapterNumber} mới
            </p>
          )}
        </div>
      </div>
    </Link>
  )
}
