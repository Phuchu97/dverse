'use client'

import Link from 'next/link'
import { Lock } from 'lucide-react'
import type { ChapterSummary } from '@/lib/api/types'
import { cn } from '@/lib/utils'

export function ChapterList({
  chapters,
  seriesSlug,
  currentChapterId,
}: {
  chapters: ChapterSummary[]
  seriesSlug: string
  currentChapterId?: string
}) {
  const sorted = [...chapters].sort((a, b) => a.chapterNumber - b.chapterNumber)

  return (
    <div className="divide-y divide-border/50 rounded-lg bg-card/78 ring-1 ring-border/50">
      {sorted.map((ch) => (
        <Link
          key={ch.id}
          href={`/chuong/${ch.id}`}
          className={cn(
            'flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-accent/5',
            currentChapterId === ch.id && 'bg-accent/10 text-accent'
          )}
        >
          <div className="min-w-0">
            <span className="font-mono tabular-nums text-muted">Ch.{ch.chapterNumber}</span>
            {ch.titleVn && <span className="ml-2">{ch.titleVn}</span>}
          </div>
          {ch.unlockType !== 'free' && <Lock className="h-3.5 w-3.5 shrink-0 text-muted" />}
        </Link>
      ))}
    </div>
  )
}
