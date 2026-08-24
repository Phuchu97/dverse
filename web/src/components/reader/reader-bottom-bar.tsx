'use client'

import { ChevronLeft, ChevronRight, List } from 'lucide-react'
import { cn } from '@/lib/utils'

type ReaderBottomBarProps = {
  chapterNumber: number
  chapterIndex?: number
  totalChapters?: number
  prevId?: string
  nextId?: string
  onNavigate: (chapterId: string) => void
  onOpenChapters: () => void
  hidden?: boolean
}

const NAV_BTN =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.94] disabled:pointer-events-none disabled:opacity-30'

/**
 * Thanh dưới: chương hiện tại + nhảy chương trước/sau.
 *
 * Cố tình chỉ giữ điều hướng chương — thao tác chính ở cuối màn hình. Về đầu
 * chương đã tách thành FAB riêng, còn lại nằm ở rail bên phải. Bar cũ nhồi 7 nút
 * nên nút nào cũng nhỏ và khó bấm bằng ngón tay.
 */
export function ReaderBottomBar({
  chapterNumber,
  chapterIndex,
  totalChapters,
  prevId,
  nextId,
  onNavigate,
  onOpenChapters,
  hidden = false,
}: ReaderBottomBarProps) {
  return (
    <div
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
        'border-t border-border/40 bg-background/90 backdrop-blur-xl',
        'pb-[max(0px,env(safe-area-inset-bottom))]',
        hidden && 'translate-y-full'
      )}
    >
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-3 sm:px-4">
        <button
          type="button"
          disabled={!prevId}
          onClick={() => prevId && onNavigate(prevId)}
          className={cn(NAV_BTN, 'text-foreground hover:bg-foreground/[0.06]')}
          aria-label="Chương trước"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onOpenChapters}
          className={cn(
            'flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2',
            'bg-foreground/[0.04] ring-1 ring-border/40',
            'transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:ring-accent/30 active:scale-[0.98]'
          )}
          aria-label="Chọn chương"
        >
          <List className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.75} />
          <span className="truncate text-sm font-medium">Chương {chapterNumber}</span>
          {chapterIndex != null && totalChapters != null && totalChapters > 0 && (
            <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted">
              {chapterIndex}/{totalChapters}
            </span>
          )}
        </button>

        <button
          type="button"
          disabled={!nextId}
          onClick={() => nextId && onNavigate(nextId)}
          className={cn(NAV_BTN, 'text-foreground hover:bg-foreground/[0.06]')}
          aria-label="Chương sau"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={2} />
        </button>
      </div>
    </div>
  )
}
