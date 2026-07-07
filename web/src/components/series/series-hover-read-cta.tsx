'use client'

import { ArrowRight } from 'lucide-react'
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
        'absolute inset-x-0 bottom-0 z-20 h-14 cursor-pointer overflow-hidden',
        className
      )}
      aria-hidden
    >
      <div
        className={cn(
          'absolute inset-x-0 bottom-0 translate-y-full px-2.5 pb-2.5',
          'transition-transform will-change-transform motion-reduce:translate-y-0',
          SLIDE_DURATION,
          SLIDE_EASE,
          'group-hover:translate-y-0 group-focus-within:translate-y-0',
          show && 'translate-y-0'
        )}
      >
        <span className={cn('flex w-full cursor-pointer items-center justify-center gap-1.5 py-2 text-xs font-medium', btnOnDark)}>
          {label}
          <ArrowRight
            className={cn(
              'h-3.5 w-3.5 transition-transform',
              SLIDE_DURATION,
              SLIDE_EASE,
              'group-hover:translate-x-0.5'
            )}
            strokeWidth={1.5}
          />
        </span>
      </div>
    </div>
  )
}
