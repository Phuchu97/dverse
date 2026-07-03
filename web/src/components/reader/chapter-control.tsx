'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ChapterMeta } from '@/lib/api/types'

type ChapterControlProps = {
  chapter: ChapterMeta
  prevId?: string
  nextId?: string
  visible: boolean
  onToggleSettings?: () => void
}

export function ChapterControl({
  chapter,
  prevId,
  nextId,
  visible,
  onToggleSettings,
}: ChapterControlProps) {
  return (
    <div
      className={cn(
        'fixed inset-x-0 top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur-md transition-opacity duration-300',
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      )}
    >
      <div className="mx-auto flex h-12 max-w-4xl items-center justify-between gap-2 px-3">
        <Link
          href={prevId ? `/chuong/${prevId}` : '#'}
          className={cn(
            'flex items-center gap-1 rounded-md px-2 py-1 text-sm transition-colors hover:bg-card',
            !prevId && 'pointer-events-none opacity-30'
          )}
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Trước</span>
        </Link>

        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-sm font-medium">
            {chapter.seriesTitle} · Ch.{chapter.chapterNumber}
          </p>
          {chapter.titleVn && (
            <p className="truncate text-xs text-muted">{chapter.titleVn}</p>
          )}
        </div>

        <div className="flex items-center gap-1">
          {onToggleSettings && (
            <button
              type="button"
              onClick={onToggleSettings}
              className="rounded-md p-2 transition-colors hover:bg-card"
              aria-label="Cài đặt"
            >
              <Settings className="h-4 w-4" />
            </button>
          )}
          <Link
            href={nextId ? `/chuong/${nextId}` : '#'}
            className={cn(
              'flex items-center gap-1 rounded-md px-2 py-1 text-sm transition-colors hover:bg-card',
              !nextId && 'pointer-events-none opacity-30'
            )}
          >
            <span className="hidden sm:inline">Sau</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}

export function useChapterKeyboardNav(prevId?: string, nextId?: string) {
  const router = useRouter()

  const navigate = useCallback(
    (dir: 'prev' | 'next') => {
      const id = dir === 'prev' ? prevId : nextId
      if (id) router.push(`/chuong/${id}`)
    },
    [prevId, nextId, router]
  )

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') navigate('prev')
      if (e.key === 'ArrowRight') navigate('next')
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [navigate])
}

export function useReaderControlBar() {
  const [visible, setVisible] = useState(true)
  const [lastScroll, setLastScroll] = useState(0)

  useEffect(() => {
    const handler = () => {
      const y = window.scrollY
      setVisible(y < 80 || y < lastScroll)
      setLastScroll(y)
    }
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [lastScroll])

  return visible
}

const PROGRESS_KEY = 'dverse-reading-progress'

export function saveLocalProgress(seriesId: string, chapterId: string, pageNumber: number) {
  if (typeof window === 'undefined') return
  const raw = localStorage.getItem(PROGRESS_KEY)
  const data: Record<string, { chapterId: string; pageNumber: number }> = raw
    ? JSON.parse(raw)
    : {}
  data[seriesId] = { chapterId, pageNumber }
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(data))
}

export function getLocalProgress(seriesId: string) {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(PROGRESS_KEY)
  if (!raw) return null
  const data = JSON.parse(raw)
  return data[seriesId] ?? null
}
