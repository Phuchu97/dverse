'use client'

import { clampPercent } from '@/lib/progress'
import { cn } from '@/lib/utils'

type ProgressBarProps = {
  /** 0-100. Ý nghĩa do call site quyết định — truyền đúng số đã chọn. */
  value: number
  /** overlay = nằm trên ảnh bìa (track trắng mờ); card = trên nền thẻ. */
  tone?: 'card' | 'overlay'
  /** Nhãn a11y — nói rõ đây là % của cái gì. */
  label?: string
  className?: string
}

export function ProgressBar({
  value,
  tone = 'card',
  label = 'Tiến độ đọc',
  className,
}: ProgressBarProps) {
  const pct = clampPercent(value)

  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn(
        'h-1 overflow-hidden rounded-full',
        tone === 'overlay' ? 'bg-white/20' : 'bg-background',
        className
      )}
    >
      <div
        className={cn(
          'h-full origin-left rounded-full transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]',
          tone === 'overlay' ? 'bg-accent-bright' : 'bg-btn-primary'
        )}
        style={{ transform: `scaleX(${pct / 100})` }}
      />
    </div>
  )
}
