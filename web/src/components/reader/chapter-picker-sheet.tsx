'use client'

import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bookmark, Check, Eye, List, Lock, X } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { CoverImage } from '@/components/ui/cover-image'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/error-state'
import { overlayModal } from '@/lib/overlays'
import { cn, formatViewCount } from '@/lib/utils'
import type { ReaderSeriesInfo } from '@/lib/api/types'

/** Số chương mỗi dải — khớp limit mặc định của API để 1 dải = 1 request. */
const RANGE_SIZE = 60

type ChapterPickerSheetProps = {
  open: boolean
  onClose: () => void
  seriesSlug: string
  series?: ReaderSeriesInfo
  currentChapterId: string
  /** Vị trí 1-based của chương đang đọc — dùng để mở đúng dải */
  currentIndex?: number
  totalChapters: number
  onSelect: (chapterId: string) => void
}

/**
 * Lưới chọn chương: dải + số chương.
 *
 * Bộ truyện ở đây có tới ~2000 chương, nên không thể tải hết một lần (payload
 * cũ 413 KB) và cũng không thể nhồi vào một <select>. Chia thành dải 60 chương,
 * chỉ tải dải đang xem — mỗi dải ~8 KB.
 */
export function ChapterPickerSheet({
  open,
  onClose,
  seriesSlug,
  series,
  currentChapterId,
  currentIndex,
  totalChapters,
  onSelect,
}: ChapterPickerSheetProps) {
  const rangeCount = Math.max(1, Math.ceil(totalChapters / RANGE_SIZE))
  const currentRange = currentIndex
    ? Math.min(rangeCount - 1, Math.floor((currentIndex - 1) / RANGE_SIZE))
    : 0
  const [range, setRange] = useState(currentRange)

  // Mở lại sheet thì luôn nhảy về dải chứa chương đang đọc. Derive lúc render
  // thay vì setState trong effect — cùng pattern với chapter-list.tsx.
  const [prevOpen, setPrevOpen] = useState(open)
  if (prevOpen !== open) {
    setPrevOpen(open)
    if (open) setRange(currentRange)
  }

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['chapter-refs', seriesSlug, range],
    queryFn: () => appApi.listSeriesChapters(seriesSlug, range + 1, RANGE_SIZE),
    enabled: open,
    staleTime: 5 * 60 * 1000,
  })

  const ranges = useMemo(
    () =>
      Array.from({ length: rangeCount }, (_, i) => ({
        index: i,
        from: i * RANGE_SIZE + 1,
        to: Math.min(totalChapters, (i + 1) * RANGE_SIZE),
      })),
    [rangeCount, totalChapters]
  )

  if (!open) return null

  const items = data?.items ?? []

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Chọn chương">
      <button
        type="button"
        aria-label="Đóng"
        onClick={onClose}
        className={cn('overlay-enter absolute inset-0', overlayModal)}
      />

      {/* Mobile: sheet trượt từ đáy · Desktop: hộp thoại giữa màn hình */}
      <div
        className={cn(
          'sheet-enter absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-hidden rounded-t-[1.5rem]',
          // text-foreground tường minh: sheet nằm ngoài vùng theme đọc nhưng cứ
          // khai báo rõ để không bao giờ lặp lại lỗi chữ tối trên nền tối.
          'bg-card/95 text-foreground ring-1 ring-border/50 shadow-lift backdrop-blur-xl',
          'sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[min(40rem,92vw)]',
          'sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[1.5rem]'
        )}
      >
        {/* Tay cầm kéo — chỉ có nghĩa trên mobile */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden>
          <span className="h-1 w-10 rounded-full bg-foreground/20" />
        </div>

        <div className="flex items-start gap-3 px-5 pb-4 pt-3 sm:pt-5">
          {series?.thumbnailUrl && (
            <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg ring-1 ring-border/40">
              <CoverImage
                src={series.thumbnailUrl}
                alt=""
                fill
                sizes="48px"
                className="object-cover"
              />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold tracking-tight text-foreground">
              {series?.titleVn ?? 'Danh sách chương'}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <List className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden />
                <span className="font-mono tabular-nums">{totalChapters}</span> chương
              </span>
              {series?.viewCount != null && (
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden />
                  <span className="font-mono tabular-nums">
                    {formatViewCount(series.viewCount)}
                  </span>
                </span>
              )}
              {series?.followCount != null && (
                <span className="inline-flex items-center gap-1">
                  <Bookmark className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden />
                  <span className="font-mono tabular-nums">
                    {formatViewCount(series.followCount)}
                  </span>
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {/*
          Dải chương wrap nhiều hàng + cuộn DỌC, không cuộn ngang. Bộ 1989
          chương có 34 dải; thanh cuộn ngang thì trên desktop bánh xe chuột không
          kéo được, người dùng bị kẹt không tới được dải cuối.
        */}
        {rangeCount > 1 && (
          <div
            className="flex max-h-[5.75rem] flex-wrap gap-1 overflow-y-auto overscroll-contain border-y border-border/40 px-5 py-2.5"
            role="tablist"
            aria-label="Dải chương"
          >
            {ranges.map((r) => (
              <button
                key={r.index}
                type="button"
                role="tab"
                aria-selected={r.index === range}
                onClick={() => setRange(r.index)}
                className={cn(
                  'shrink-0 rounded-lg px-3 py-1.5 font-mono text-xs tabular-nums transition-colors duration-200',
                  r.index === range
                    ? 'bg-accent/12 text-accent ring-1 ring-accent/30'
                    : 'text-muted hover:bg-foreground/[0.05] hover:text-foreground'
                )}
              >
                {r.from}–{r.to}
              </button>
            ))}
          </div>
        )}

        <div className="max-h-[52dvh] overflow-y-auto overscroll-contain px-5 py-4 sm:max-h-[26rem]">
          {isLoading && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {Array.from({ length: 24 }).map((_, i) => (
                <Skeleton key={i} className="h-11 rounded-lg" />
              ))}
            </div>
          )}

          {isError && (
            <ErrorState
              title="Không tải được danh sách chương"
              onRetry={() => refetch()}
              retrying={isRefetching}
            />
          )}

          {!isLoading && !isError && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {items.map((ch) => {
                const isCurrent = ch.id === currentChapterId
                const isLocked = ch.unlockType !== 'free'
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      onSelect(ch.id)
                      onClose()
                    }}
                    aria-current={isCurrent ? 'true' : undefined}
                    title={
                      ch.titleVn
                        ? `Chương ${ch.chapterNumber} — ${ch.titleVn}`
                        : `Chương ${ch.chapterNumber}`
                    }
                    className={cn(
                      'relative flex h-11 items-center justify-center rounded-lg font-mono text-sm tabular-nums',
                      'transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.96]',
                      isCurrent
                        ? 'bg-accent/12 text-accent ring-1 ring-accent/45'
                        : cn(
                            'bg-foreground/[0.04] ring-1 ring-border/40 hover:bg-foreground/[0.08] hover:ring-accent/25',
                            // Đã đọc: giảm nhấn, không đổi nền — nền dành cho
                            // chương đang đọc.
                            ch.isRead ? 'text-foreground/50' : 'text-foreground'
                          )
                    )}
                  >
                    {isCurrent ? (
                      <>
                        <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                        <span className="sr-only">Chương {ch.chapterNumber} — đang đọc</span>
                      </>
                    ) : (
                      ch.chapterNumber
                    )}

                    {!isCurrent && ch.isRead && (
                      <>
                        <Check
                          className="absolute right-1 top-1 h-2.5 w-2.5 text-accent/70"
                          strokeWidth={3}
                          aria-hidden
                        />
                        <span className="sr-only">đã đọc</span>
                      </>
                    )}
                    {isLocked && (
                      <>
                        <Lock
                          className="absolute bottom-1 right-1 h-2.5 w-2.5 text-muted/80"
                          strokeWidth={2.5}
                          aria-hidden
                        />
                        <span className="sr-only">cần mở khoá</span>
                      </>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
