'use client'

import { BookOpen } from 'lucide-react'
import { btnOnDark } from '@/lib/button-styles'
import { cn } from '@/lib/utils'

/** Easing mượt — trượt từ đáy lên */
const SLIDE_EASE = 'ease-[cubic-bezier(0.16,1,0.3,1)]'
const SLIDE_DURATION = 'duration-[650ms]'

type SeriesHoverReadCtaProps = {
  className?: string
  label?: string
  /** Luôn hiện CTA (vd. card đang được chọn) */
  show?: boolean
}

export function SeriesHoverReadCta({
  className,
  label = 'Đọc ngay',
  show = false,
}: SeriesHoverReadCtaProps) {
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-0 bottom-0 z-20 overflow-hidden px-2.5 pb-2.5',
        className
      )}
      aria-hidden
    >
      <span
        className={cn(
          'flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium',
          btnOnDark,
          // Ẩn mặc định — opacity là cổng chính (không bị prefers-reduced-motion phá)
          'translate-y-[120%] opacity-0',
          'transition-[transform,opacity] will-change-transform',
          SLIDE_DURATION,
          SLIDE_EASE,
          // Hiện khi hover / focus card cha (.group)
          'group-hover:translate-y-0 group-hover:opacity-100',
          'group-focus-within:translate-y-0 group-focus-within:opacity-100',
          // Reduce motion: bỏ trượt, vẫn ẩn bằng opacity đến khi hover
          'motion-reduce:translate-y-0 motion-reduce:transition-opacity',
          show && 'translate-y-0 opacity-100'
        )}
      >
        {label}
        <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
      </span>
    </div>
  )
}
