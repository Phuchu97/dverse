'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, ArrowUp, List, Settings } from 'lucide-react'
import type { ChapterSummary } from '@/lib/api/types'
import { cn } from '@/lib/utils'
import { ChapterPicker } from './chapter-picker'
import { useScrollHide } from '@/lib/hooks/use-scroll-hide'

type ChapterBottomBarProps = {
  chapters: ChapterSummary[]
  currentId: string
  seriesSlug?: string
  prevId?: string
  nextId?: string
  onToggleSettings?: () => void
}

export function ChapterBottomBar({
  chapters,
  currentId,
  seriesSlug,
  prevId,
  nextId,
  onToggleSettings,
}: ChapterBottomBarProps) {
  const router = useRouter()
  const hidden = useScrollHide()

  const goTo = (id: string) => {
    if (id !== currentId) router.push(`/chuong/${id}`)
  }

  return (
    <div
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 flex justify-center p-2 transition-transform duration-300 sm:bottom-2',
        hidden && 'translate-y-full'
      )}
    >
      <div className="flex w-full max-w-xl items-center gap-1.5 rounded-xl border border-border/60 bg-background/95 p-2 shadow-lg backdrop-blur-md sm:gap-2 sm:p-2.5">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-card hover:text-foreground"
          aria-label="Lên đầu"
        >
          <ArrowUp className="h-4 w-4" />
        </button>

        {seriesSlug && (
          <Link
            href={`/truyen/${seriesSlug}#chapters`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-card hover:text-foreground"
            aria-label="Danh sách chương"
          >
            <List className="h-4 w-4" />
          </Link>
        )}

        <button
          type="button"
          disabled={!prevId}
          onClick={() => prevId && goTo(prevId)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-card disabled:opacity-30"
          aria-label="Chương trước"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <ChapterPicker chapters={chapters} currentId={currentId} onSelect={goTo} />

        <button
          type="button"
          disabled={!nextId}
          onClick={() => nextId && goTo(nextId)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-card disabled:opacity-30"
          aria-label="Chương sau"
        >
          <ArrowRight className="h-4 w-4" />
        </button>

        {onToggleSettings && (
          <button
            type="button"
            onClick={onToggleSettings}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-card hover:text-foreground"
            aria-label="Cài đặt"
          >
            <Settings className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}
