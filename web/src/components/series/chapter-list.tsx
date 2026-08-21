'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Check, ChevronLeft, ChevronRight, Lock } from 'lucide-react'
import type { ChapterSummary } from '@/lib/api/types'
import { btnTabActive } from '@/lib/button-styles'
import { cn } from '@/lib/utils'

const CHAPTERS_PER_PAGE = 10

type PageToken = number | 'ellipsis'

function buildPageTokens(current: number, total: number): PageToken[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis', total]
  }
  if (current >= total - 3) {
    return [1, 'ellipsis', total - 4, total - 3, total - 2, total - 1, total]
  }
  return [1, 'ellipsis', current - 1, current, current + 1, 'ellipsis', total]
}

function findPageForChapter(chapters: ChapterSummary[], chapterId?: string) {
  if (!chapterId) return 1
  const index = chapters.findIndex((ch) => ch.id === chapterId)
  if (index < 0) return 1
  return Math.floor(index / CHAPTERS_PER_PAGE) + 1
}

export function ChapterList({
  chapters,
  currentChapterId,
}: {
  chapters: ChapterSummary[]
  seriesSlug?: string
  currentChapterId?: string
}) {
  const sorted = useMemo(
    () => [...chapters].sort((a, b) => a.chapterNumber - b.chapterNumber),
    [chapters]
  )

  const totalPages = Math.max(1, Math.ceil(sorted.length / CHAPTERS_PER_PAGE))
  const [page, setPage] = useState(() => findPageForChapter(sorted, currentChapterId))
  const [animKey, setAnimKey] = useState(0)
  const [prevChapterId, setPrevChapterId] = useState(currentChapterId)

  // Nhảy tới trang chứa chương đang đọc khi target đổi — derive lúc render
  if (prevChapterId !== currentChapterId) {
    setPrevChapterId(currentChapterId)
    setPage(findPageForChapter(sorted, currentChapterId))
  }

  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * CHAPTERS_PER_PAGE
  const visible = sorted.slice(start, start + CHAPTERS_PER_PAGE)
  const rangeStart = sorted.length === 0 ? 0 : start + 1
  const rangeEnd = Math.min(start + CHAPTERS_PER_PAGE, sorted.length)
  const pageTokens = buildPageTokens(safePage, totalPages)

  const goToPage = (next: number) => {
    if (next < 1 || next > totalPages || next === safePage) return
    setPage(next)
    setAnimKey((k) => k + 1)
    document.getElementById('chapters')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  if (sorted.length === 0) {
    return (
      <div className="rounded-[1.25rem] bg-foreground/[0.03] p-1.5 ring-1 ring-border/40">
        <div className="rounded-[calc(1.25rem-0.375rem)] bg-card/60 px-6 py-12 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <p className="text-sm text-muted">Chưa có chương nào được xuất bản.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 px-0.5">
        <p className="text-xs font-medium tracking-wide text-muted">
          <span className="font-mono tabular-nums text-foreground/80">{sorted.length}</span>{' '}
          chương
        </p>
        {totalPages > 1 && (
          <p className="text-xs text-muted">
            <span className="font-mono tabular-nums text-foreground/70">
              {rangeStart}–{rangeEnd}
            </span>{' '}
            / {sorted.length}
          </p>
        )}
      </div>

      <div className="rounded-[1.25rem] bg-foreground/[0.03] p-1.5 ring-1 ring-border/40">
        <div className="overflow-hidden rounded-[calc(1.25rem-0.375rem)] bg-card/78 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] ring-1 ring-border/30">
          <div key={animKey} className="divide-y divide-border/40">
            {visible.map((ch, index) => {
              const isCurrent = currentChapterId === ch.id
              return (
                <Link
                  key={ch.id}
                  href={`/chuong/${ch.id}`}
                  style={{ animationDelay: `${index * 30}ms` }}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={cn(
                    'chapter-page-enter group flex items-center justify-between gap-3 px-4 py-3.5 text-sm transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                    'hover:bg-accent/[0.06] active:scale-[0.995]',
                    // Đã đọc: chỉ giảm nhấn, KHÔNG dùng nền — nền dành riêng cho
                    // chương đang đọc, tránh hai trạng thái đánh nhau.
                    ch.isRead && !isCurrent && 'text-foreground/55',
                    isCurrent && 'bg-accent/10 text-accent'
                  )}
                >
                  <div className="min-w-0">
                    <span className="font-mono text-xs tabular-nums text-muted transition-colors group-hover:text-foreground/70">
                      Ch.{ch.chapterNumber}
                    </span>
                    {ch.titleVn && (
                      <span className="ml-2.5 text-[0.9375rem] leading-snug">{ch.titleVn}</span>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {ch.isRead && (
                      <>
                        <Check
                          className="h-3.5 w-3.5 text-accent/70"
                          strokeWidth={2}
                          aria-hidden
                        />
                        <span className="sr-only">Đã đọc</span>
                      </>
                    )}
                    {ch.unlockType !== 'free' && (
                      <Lock className="h-3.5 w-3.5 text-muted/80" strokeWidth={1.75} aria-hidden />
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="Phân trang danh sách chương"
          className="rounded-[1.25rem] bg-foreground/[0.03] p-1.5 ring-1 ring-border/40"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[calc(1.25rem-0.375rem)] bg-card/50 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:px-4">
            <button
              type="button"
              onClick={() => goToPage(safePage - 1)}
              disabled={safePage <= 1}
              aria-label="Trang trước"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                'ring-1 ring-border/50 hover:ring-accent/30 hover:text-accent active:scale-[0.97]',
                'disabled:pointer-events-none disabled:opacity-35'
              )}
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Trước</span>
            </button>

            <div className="flex flex-wrap items-center justify-center gap-1">
              {pageTokens.map((token, i) =>
                token === 'ellipsis' ? (
                  <span
                    key={`ellipsis-${i}`}
                    className="px-1.5 font-mono text-xs tabular-nums text-muted/60"
                    aria-hidden
                  >
                    ...
                  </span>
                ) : (
                  <button
                    key={token}
                    type="button"
                    onClick={() => goToPage(token)}
                    aria-label={`Trang ${token}`}
                    aria-current={token === safePage ? 'page' : undefined}
                    className={cn(
                      'min-w-[2rem] rounded-full px-2.5 py-1.5 font-mono text-xs tabular-nums transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.95]',
                      token === safePage
                        ? btnTabActive
                        : 'text-muted ring-1 ring-transparent hover:bg-foreground/[0.04] hover:text-foreground hover:ring-border/40'
                    )}
                  >
                    {token}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => goToPage(safePage + 1)}
              disabled={safePage >= totalPages}
              aria-label="Trang sau"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                'ring-1 ring-border/50 hover:ring-accent/30 hover:text-accent active:scale-[0.97]',
                'disabled:pointer-events-none disabled:opacity-35'
              )}
            >
              <span className="hidden sm:inline">Sau</span>
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </nav>
      )}
    </div>
  )
}
