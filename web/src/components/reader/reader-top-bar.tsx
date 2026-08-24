'use client'

import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

type ReaderTopBarProps = {
  seriesTitle?: string
  seriesSlug?: string
  chapterNumber: number
  chapterTitle?: string
  /** 0-100 — tiến độ trong chương, vẽ thành hairline dưới đáy bar */
  percent: number
  hidden?: boolean
}

/**
 * Thanh trên của reader: đường về truyện + đang đọc chương nào + tiến độ.
 *
 * Tự ẩn khi cuộn xuống để nhường màn hình cho nội dung, hiện lại khi cuộn lên —
 * nhưng thanh tiến độ thì KHÔNG ẩn, vì đó là thông tin người đọc luôn cần.
 */
export function ReaderTopBar({
  seriesTitle,
  seriesSlug,
  chapterNumber,
  chapterTitle,
  percent,
  hidden = false,
}: ReaderTopBarProps) {
  const pct = Math.min(100, Math.max(0, Math.round(percent)))
  const backHref = seriesSlug ? `/truyen/${seriesSlug}` : '/'

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
          'border-b border-border/40 bg-background/90 backdrop-blur-xl',
          hidden && '-translate-y-full'
        )}
      >
        <div className="flex h-[var(--header-height)] items-center gap-3 px-3 sm:px-4">
          <Link
            href={backHref}
            className={cn(
              'flex shrink-0 items-center gap-0.5 rounded-full py-1.5 pl-1 pr-2.5 text-sm font-medium text-accent',
              'transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-accent/10 active:scale-[0.97]'
            )}
          >
            <ChevronLeft className="h-4.5 w-4.5" strokeWidth={2} />
            <span className="hidden sm:inline">Quay lại</span>
          </Link>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p className="truncate text-sm">
              {seriesTitle && (
                <span className="font-semibold tracking-tight">{seriesTitle}</span>
              )}
              <span className="text-muted">
                {seriesTitle ? ' · ' : ''}Chương {chapterNumber}
                {chapterTitle ? ` — ${chapterTitle}` : ''}
              </span>
            </p>
          </div>

          {/* Giữ chỗ đối xứng với nút Quay lại để tiêu đề cân giữa trên mobile */}
          <span className="w-8 shrink-0 sm:hidden" aria-hidden />
        </div>
      </header>

      {/* Hairline tiến độ — luôn hiện, kể cả khi bar đã ẩn */}
      <div
        className="fixed inset-x-0 top-0 z-[51] h-[3px] bg-transparent"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Tiến độ đọc chương"
      >
        <div
          className="h-full origin-left bg-accent transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
    </>
  )
}
