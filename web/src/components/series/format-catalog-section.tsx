'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Flame } from 'lucide-react'
import { RevealSection } from '@/components/react-bits'
import { SeriesCardRail } from '@/components/series/series-card-rail'
import { cn } from '@/lib/utils'
import type { SeriesCard } from '@/lib/api/types'

const ICON_STROKE = 1.5
const RAIL_LIMIT = 10

type FormatCatalogSectionProps = {
  manga: SeriesCard[]
  lightNovel: SeriesCard[]
}

const FORMAT_META = {
  manga: {
    id: 'manga' as const,
    label: 'Manga',
    title: 'Top truyện tranh',
    href: '/tim-kiem?format=manga&sort=rating',
    image: '/formats/manga-book.png',
    accent: 'text-accent-bright',
    bar: 'bg-accent-bright',
    ring: 'ring-accent-bright/25',
  },
  light_novel: {
    id: 'light_novel' as const,
    label: 'Light novel',
    title: 'Top tiểu thuyết',
    href: '/tim-kiem?format=light_novel&sort=rating',
    image: '/formats/novel-scroll.png',
    accent: 'text-[#b8962a] dark:text-[#e8c547]',
    bar: 'bg-[#c9a227]',
    ring: 'ring-[#c9a227]/30',
  },
}

function FormatRailBlock({
  meta,
  items,
}: {
  meta: (typeof FORMAT_META)[keyof typeof FORMAT_META]
  items: SeriesCard[]
}) {
  if (items.length === 0) return null
  const visible = items.slice(0, RAIL_LIMIT)

  return (
    <div className={cn('space-y-4 rounded-[1.5rem]')}>
      <div className="flex items-end justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0f1214] ring-1 ring-white/10">
            <Image
              src={meta.image}
              alt=""
              width={88}
              height={88}
              className="h-[115%] w-[115%] object-cover"
            />
          </span>
          <div className="min-w-0">
          <div className="flex items-center gap-2">
            
          <Flame
            className={cn('h-[1.125rem] w-[1.125rem] fill-orange-500/35 sm:h-5 sm:w-5', meta.accent, {
              'fill-blue-500/35': meta.id === 'manga',
              'fill-orange-500/35': meta.id === 'light_novel',
            })}
            strokeWidth={2}
          />
            <p className={cn('font-mono text-[10px] uppercase tracking-[0.2em]', meta.accent)}>
              {meta.label}
            </p>
          </div>
            <h3 className="flex items-center gap-2 text-lg font-bold tracking-tight sm:text-xl">
              
              {meta.title}
            </h3>
          </div>
        </div>
        <Link
          href={meta.href}
          className="group inline-flex shrink-0 items-center gap-1 rounded-full bg-foreground/[0.04] px-3.5 py-1.5 text-xs font-medium ring-1 ring-border/50 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:ring-accent/30 active:scale-[0.98]"
        >
          Xem tất cả
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            strokeWidth={ICON_STROKE}
          />
        </Link>
      </div>

      <SeriesCardRail items={visible} blockId="rating" priorityCount={3} />
    </div>
  )
}

export function FormatCatalogSection({ manga, lightNovel }: FormatCatalogSectionProps) {
  if (manga.length === 0 && lightNovel.length === 0) return null

  return (
    <RevealSection className="space-y-6">

      <div className="space-y-5">
        <FormatRailBlock meta={FORMAT_META.manga} items={manga} />
        <FormatRailBlock meta={FORMAT_META.light_novel} items={lightNovel} />
      </div>
    </RevealSection>
  )
}
