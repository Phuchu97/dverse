'use client'

import { cn } from '@/lib/utils'

type ReaderProgressBarProps =
  | {
      mode?: 'pages'
      currentPage: number
      totalPages: number
      className?: string
    }
  | {
      mode: 'percent'
      percent: number
      className?: string
    }

/** Thanh tiến độ mảnh sát mép trên + chip — tối giản, không che nội dung. */
export function ReaderProgressBar(props: ReaderProgressBarProps) {
  const className = props.className
  const pct =
    props.mode === 'percent'
      ? Math.min(100, Math.max(0, Math.round(props.percent)))
      : props.totalPages <= 0
        ? 0
        : Math.min(100, Math.round((props.currentPage / props.totalPages) * 100))

  if (props.mode !== 'percent' && props.totalPages <= 0) return null

  return (
    <>
      <div
        className={cn('fixed inset-x-0 top-0 z-[55] h-0.5 bg-border/40', className)}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Tiến độ đọc"
      >
        <div
          className="h-full origin-left bg-accent transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
      <div className="pointer-events-none fixed right-3 top-[4.5rem] z-40 rounded-full bg-card/80 px-2.5 py-1 font-mono text-[10px] tabular-nums text-muted shadow-soft ring-1 ring-border/40 backdrop-blur-md">
        {props.mode === 'percent' ? `${pct}%` : `${props.currentPage}/${props.totalPages}`}
      </div>
    </>
  )
}
