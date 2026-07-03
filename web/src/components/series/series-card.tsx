'use client'

import Link from 'next/link'
import Image from 'next/image'
import { resolveMediaUrl } from '@/lib/api/client'
import { cn, formatViewCount } from '@/lib/utils'
import type { SeriesCard } from '@/lib/api/types'

type SeriesCardProps = {
  series: SeriesCard
  className?: string
  priority?: boolean
}

const statusLabels: Record<string, string> = {
  ongoing: 'Đang ra',
  completed: 'Hoàn thành',
  hiatus: 'Tạm dừng',
}

export function SeriesCardTile({ series, className, priority }: SeriesCardProps) {
  return (
    <Link
      href={`/truyen/${series.slug}`}
      className={cn('group block', className)}
    >
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-card/78 backdrop-blur-md ring-1 ring-border/50 transition-all duration-300 group-hover:ring-accent/40 group-hover:shadow-lg group-hover:shadow-accent/5">
        <Image
          src={resolveMediaUrl(series.thumbnailUrl)}
          alt={series.titleVn}
          fill
          sizes="(max-width: 640px) 40vw, 180px"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          priority={priority}
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/90 via-background/50 to-transparent p-2 pt-8">
          {series.latestChapter && (
            <span className="text-[10px] font-mono tabular-nums text-accent">
              Ch.{series.latestChapter.chapterNumber}
            </span>
          )}
        </div>
      </div>
      <h3 className="mt-2 line-clamp-2 text-sm font-medium leading-snug group-hover:text-accent">
        {series.titleVn}
      </h3>
      <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
        <span>{statusLabels[series.status] ?? series.status}</span>
        {series.systemRating != null && (
          <span className="font-mono tabular-nums">★ {series.systemRating.toFixed(1)}</span>
        )}
      </div>
    </Link>
  )
}

export function SeriesCardCompact({ series }: { series: SeriesCard }) {
  return (
    <Link
      href={`/truyen/${series.slug}`}
      className="flex gap-3 rounded-lg bg-card/78 p-2 ring-1 ring-border/50 transition-colors hover:ring-accent/30"
    >
      <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-md">
        <Image
          src={resolveMediaUrl(series.thumbnailUrl)}
          alt={series.titleVn}
          fill
          sizes="48px"
          className="object-cover"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-1 text-sm font-medium">{series.titleVn}</p>
        {series.latestChapter && (
          <p className="text-xs text-muted">
            Chương {series.latestChapter.chapterNumber}
            {series.latestChapter.titleVn ? ` · ${series.latestChapter.titleVn}` : ''}
          </p>
        )}
      </div>
    </Link>
  )
}

export function SeriesHero({ series }: { series: import('@/lib/api/types').SeriesDetail }) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-card/78 ring-1 ring-border/50">
      {series.bannerUrl && (
        <div className="absolute inset-0">
          <Image
            src={resolveMediaUrl(series.bannerUrl)}
            alt=""
            fill
            className="object-cover opacity-30 blur-sm"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-background/60" />
        </div>
      )}
      <div className="relative flex flex-col gap-6 p-6 sm:flex-row">
        <div className="relative mx-auto h-52 w-36 shrink-0 overflow-hidden rounded-lg shadow-xl sm:mx-0">
          <Image
            src={resolveMediaUrl(series.thumbnailUrl)}
            alt={series.titleVn}
            fill
            sizes="144px"
            className="object-cover"
            priority
          />
        </div>
        <div className="flex-1 text-center sm:text-left">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{series.titleVn}</h1>
          {series.author && <p className="mt-1 text-muted">{series.author}</p>}
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            <span className="rounded-full bg-accent-muted px-3 py-0.5 text-xs text-accent">
              {series.format}
            </span>
            <span className="rounded-full bg-card px-3 py-0.5 text-xs text-muted ring-1 ring-border">
              {statusLabels[series.status] ?? series.status}
            </span>
            {series.averageRating != null && series.ratingCount != null && (
              <span className="font-mono text-xs tabular-nums text-muted">
                ★ {series.averageRating.toFixed(1)} ({formatViewCount(series.ratingCount)})
              </span>
            )}
          </div>
          {series.synopsisVn && (
            <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-muted sm:line-clamp-3">
              {series.synopsisVn}
            </p>
          )}
          {series.chapters.length > 0 && (
            <Link
              href={`/chuong/${series.chapters[series.chapters.length - 1].id}`}
              className="mt-5 inline-flex rounded-full bg-accent px-6 py-2 text-sm font-medium text-background transition-colors hover:bg-accent-hover"
            >
              Đọc ngay
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
