'use client'

import { ChevronDown } from 'lucide-react'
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
    <div className={cn('relative min-w-0 flex-1', className)}>
      <select
        value={currentId}
        onChange={(e) => onSelect(e.target.value)}
        className="h-10 w-full min-w-0 appearance-none truncate rounded-lg border border-border bg-card py-0 pl-2.5 pr-9 text-sm outline-none focus:ring-1 focus:ring-accent"
        aria-label="Chọn chương"
      >
        {sorted.map((ch) => (
          <option key={ch.id} value={ch.id}>
            Ch.{ch.chapterNumber}
            {ch.titleVn ? ` — ${ch.titleVn}` : ''}
            {ch.unlockType !== 'free' ? ' · Khóa' : ''}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        strokeWidth={1.5}
        aria-hidden
      />
    </div>
  )
}
