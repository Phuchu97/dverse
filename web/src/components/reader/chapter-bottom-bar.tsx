'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, ArrowUp, List, Settings, type LucideIcon } from 'lucide-react'
import type { ChapterSummary } from '@/lib/api/types'
import { cn } from '@/lib/utils'
import { ChapterPicker } from './chapter-picker'
import { useFooterLift } from '@/lib/hooks/use-footer-lift'
import { useScrollHide } from '@/lib/hooks/use-scroll-hide'

type ExtraAction = {
  icon: LucideIcon
  label: string
  onClick: () => void
}

type ChapterBottomBarProps = {
  chapters: ChapterSummary[]
  currentId: string
  seriesSlug?: string
  prevId?: string
  nextId?: string
  onToggleSettings?: () => void
  /** Nút phụ (vd: bình luận) — nằm trong bar, không FAB đè lên UI khác */
  extraActions?: ExtraAction[]
}

const ICON_BTN =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-card hover:text-foreground active:scale-[0.94]'

export function ChapterBottomBar({
  chapters,
  currentId,
  seriesSlug,
  prevId,
  nextId,
  onToggleSettings,
  extraActions,
}: ChapterBottomBarProps) {
  const router = useRouter()
  const hidden = useScrollHide()
  const footerLift = useFooterLift()

  const goTo = (id: string) => {
    if (id !== currentId) router.push(`/chuong/${id}`)
  }

  return (
    <div
      className={cn(
        'fixed inset-x-0 z-40 flex justify-center p-2 transition-[transform,bottom] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
        footerLift === 0 && 'bottom-0 sm:bottom-2',
        hidden && 'translate-y-full'
      )}
      style={footerLift > 0 ? { bottom: footerLift } : undefined}
    >
      <div className="w-full max-w-xl rounded-2xl bg-foreground/[0.04] p-1 ring-1 ring-border/50 shadow-lift">
        <div className="flex items-center gap-1.5 rounded-[calc(var(--radius-2xl)-0.25rem)] bg-background/95 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-md sm:gap-2 sm:p-2">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className={cn(ICON_BTN, 'hidden sm:flex')}
            aria-label="Lên đầu"
          >
            <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
          </button>

          {seriesSlug && (
            <Link
              href={`/truyen/${seriesSlug}#chapters`}
              className={ICON_BTN}
              aria-label="Danh sách chương"
            >
              <List className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          )}

          <button
            type="button"
            disabled={!prevId}
            onClick={() => prevId && goTo(prevId)}
            className={cn(ICON_BTN, 'text-foreground disabled:opacity-30')}
            aria-label="Chương trước"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <ChapterPicker chapters={chapters} currentId={currentId} onSelect={goTo} />

          <button
            type="button"
            disabled={!nextId}
            onClick={() => nextId && goTo(nextId)}
            className={cn(ICON_BTN, 'text-foreground disabled:opacity-30')}
            aria-label="Chương sau"
          >
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </button>

          {extraActions?.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className={ICON_BTN}
              aria-label={action.label}
            >
              <action.icon className="h-4 w-4" strokeWidth={1.5} />
            </button>
          ))}

          {onToggleSettings && (
            <button
              type="button"
              onClick={onToggleSettings}
              className={ICON_BTN}
              aria-label="Cài đặt"
            >
              <Settings className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
