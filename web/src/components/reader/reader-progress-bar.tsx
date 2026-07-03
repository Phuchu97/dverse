'use client'

import { cn } from '@/lib/utils'

type ReaderProgressBarProps = {
  currentPage: number
  totalPages: number
  className?: string
}

export function ReaderProgressBar({ currentPage, totalPages, className }: ReaderProgressBarProps) {
  if (totalPages <= 0) return null
  const pct = Math.min(100, Math.round((currentPage / totalPages) * 100))

  return (
    <div
      className={cn(
        'fixed inset-x-0 top-12 z-30 border-b border-border/50 bg-background/90 backdrop-blur-md',
        className
      )}
    >
      <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-1.5">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-card">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted">
          {currentPage}/{totalPages}
        </span>
      </div>
    </div>
  )
}
