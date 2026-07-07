'use client'

import { Loader2 } from 'lucide-react'
import { CommentItem } from '@/components/social/comment-item'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { btnTabInactive } from '@/lib/button-styles'
import type { Comment } from '@/lib/api/types'
import type { CommentTarget } from '@/lib/comment-target'
import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

type CommentListProps = {
  target: CommentTarget
  items: Comment[]
  total: number
  hasMore: boolean
  isLoading: boolean
  isFetchingNextPage: boolean
  onLoadMore: () => void
  emptyIcon: LucideIcon
  emptyTitle?: string
  emptyDescription?: string
  emptyClassName?: string
  inPaperSurface?: boolean
}

export function CommentList({
  target,
  items,
  total,
  hasMore,
  isLoading,
  isFetchingNextPage,
  onLoadMore,
  emptyIcon: EmptyIcon,
  emptyTitle = 'Chưa có bình luận',
  emptyDescription = 'Hãy là người đầu tiên chia sẻ cảm nhận.',
  emptyClassName,
  inPaperSurface,
}: CommentListProps) {
  return (
    <div className="space-y-4">
      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-4 w-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && items.length === 0 && (
        <EmptyState
          icon={EmptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          className={cn(
            inPaperSurface
              ? 'border-paper-border bg-paper-input/60 py-8 ring-0'
              : 'border border-border/50 bg-card/40 py-8 ring-0',
            emptyClassName
          )}
        />
      )}

      {items.map((c) => (
        <CommentItem key={c.id} comment={c} target={target} inPaperSurface={inPaperSurface} />
      ))}

      {hasMore && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isFetchingNextPage}
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors',
              inPaperSurface
                ? 'border border-paper-border bg-paper-input text-paper-ink hover:bg-white'
                : btnTabInactive,
              'disabled:opacity-60',
              !inPaperSurface && 'hover:text-foreground'
            )}
          >
            {isFetchingNextPage && (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
            )}
            Xem thêm bình luận
            {total > 0 && (
              <span className="font-mono text-xs tabular-nums text-muted">
                ({items.length}/{total})
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
