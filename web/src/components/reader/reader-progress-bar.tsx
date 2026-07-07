'use client'

import { cn } from '@/lib/utils'

type ReaderProgressBarProps = {
  currentPage: number
  totalPages: number
  className?: string
}

/** Thanh tiến độ mảnh sát mép trên + chip đếm trang — tối giản, không che nội dung. */
export function ReaderProgressBar({ currentPage, totalPages, className }: ReaderProgressBarProps) {
  if (totalPages <= 0) return null
  const pct = Math.min(100, Math.round((currentPage / totalPages) * 100))

  return (
    <>
      <div
        className={cn('fixed inset-x-0 top-0 z-[55] h-0.5 bg-border/40', className)}
        role="progressbar"
        aria-valuenow={currentPage}
        aria-valuemin={1}
        aria-valuemax={totalPages}
        aria-label="Tiến độ đọc"
      >
        <div
          className="h-full origin-left bg-accent transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
      <div className="pointer-events-none fixed right-3 top-[4.5rem] z-40 rounded-full bg-card/80 px-2.5 py-1 font-mono text-[10px] tabular-nums text-muted shadow-soft ring-1 ring-border/40 backdrop-blur-md">
        {currentPage}/{totalPages}
      </div>
    </>
  )
}
