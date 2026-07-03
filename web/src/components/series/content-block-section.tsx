'use client'

import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SeriesCardTile } from '@/components/series/series-card'
import { staggerSections } from '@/lib/gsap/presets'
import type { ContentBlock } from '@/lib/api/types'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger)
}

export function ContentBlockSection({ block }: { block: ContentBlock }) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    staggerSections(ref.current)
  }, [block.id])

  return (
    <section ref={ref} data-stagger-section className="space-y-4">
      <h2 className="text-lg font-semibold tracking-tight">{block.title}</h2>
      {block.type === 'carousel' ? (
        <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin">
          {block.items.map((item, i) => (
            <SeriesCardTile key={item.id} series={item} className="w-36 shrink-0" priority={i < 4} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {block.items.map((item, i) => (
            <SeriesCardTile key={item.id} series={item} priority={i < 6} />
          ))}
        </div>
      )}
    </section>
  )
}
