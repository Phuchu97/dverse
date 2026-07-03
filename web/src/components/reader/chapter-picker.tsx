'use client'

import type { ChapterSummary } from '@/lib/api/types'
import { cn } from '@/lib/utils'

type ChapterPickerProps = {
  chapters: ChapterSummary[]
  currentId: string
  onSelect: (chapterId: string) => void
  className?: string
}

export function ChapterPicker({
  chapters,
  currentId,
  onSelect,
  className,
}: ChapterPickerProps) {
  const sorted = [...chapters].sort((a, b) => a.chapterNumber - b.chapterNumber)

  return (
    <select
      value={currentId}
      onChange={(e) => onSelect(e.target.value)}
      className={cn(
        'h-10 min-w-0 flex-1 rounded-lg border border-border bg-card px-2 text-sm outline-none focus:ring-1 focus:ring-accent',
        className
      )}
      aria-label="Chọn chương"
    >
      {sorted.map((ch) => (
        <option key={ch.id} value={ch.id}>
          Ch.{ch.chapterNumber}
          {ch.titleVn ? ` — ${ch.titleVn}` : ''}
          {ch.unlockType !== 'free' ? ' 🔒' : ''}
        </option>
      ))}
    </select>
  )
}
