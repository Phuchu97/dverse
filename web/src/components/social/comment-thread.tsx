'use client'

import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { MessageSquare, Send } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { GuestGateDialog, useGuestGate } from '@/components/auth/guest-gate'
import { CommentList } from '@/components/social/comment-list'
import { btnPrimary, btnTabActive, btnTabInactive } from '@/lib/button-styles'
import { commentListPrefix, type CommentTarget } from '@/lib/comment-target'
import { useCommentList } from '@/hooks/use-comment-list'
import { commentInputClass, commentSurfaceClass } from '@/components/social/comment-surface'
import { cn } from '@/lib/utils'

type CommentThreadProps = {
  target: CommentTarget
  enabled?: boolean
  emptyTitle?: string
  emptyDescription?: string
  className?: string
}

export function CommentThread({
  target,
  enabled = true,
  emptyTitle = 'Chưa có bình luận',
  emptyDescription = 'Hãy là người đầu tiên chia sẻ cảm nhận.',
  className,
}: CommentThreadProps) {
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const queryClient = useQueryClient()
  const { open: gateOpen, setOpen: setGateOpen, requireAuth } = useGuestGate()

  const {
    items,
    total,
    hasMore,
    isLoading,
    isFetchingNextPage,
    fetchNextPage,
  } = useCommentList(target, sort, enabled)

  const createMutation = useMutation({
    mutationFn: (text: string) => appApi.createComment(target, text),
    onSuccess: () => {
      setContent('')
      setError('')
      queryClient.invalidateQueries({ queryKey: commentListPrefix(target) })
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data
        ?.message
      setError(msg ?? 'Không thể gửi bình luận')
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const text = content.trim()
    if (!text || createMutation.isPending) return
    requireAuth(() => createMutation.mutate(text))
  }

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(['newest', 'oldest'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSort(s)}
              className={cn(
                'rounded-full px-3 py-1 text-xs transition-colors',
                sort === s ? btnTabActive : btnTabInactive
              )}
            >
              {s === 'newest' ? 'Mới nhất' : 'Cũ nhất'}
            </button>
          ))}
        </div>
        {!isLoading && total > 0 && (
          <span className="text-xs text-muted">{total} bình luận</span>
        )}
      </div>

      <div className={commentSurfaceClass}>
        <CommentList
          target={target}
          items={items}
          total={total}
          hasMore={hasMore}
          isLoading={isLoading}
          isFetchingNextPage={isFetchingNextPage}
          onLoadMore={() => fetchNextPage()}
          emptyIcon={MessageSquare}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
          inPaperSurface
        />

        <form onSubmit={handleSubmit} className="mt-4 border-t border-paper-border pt-4">
          {error && <p className="mb-2 text-xs text-red-500">{error}</p>}
          <div className="flex gap-2">
            <input
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Viết bình luận..."
              className={cn('flex-1', commentInputClass)}
            />
            <button
              type="submit"
              disabled={createMutation.isPending || !content.trim()}
              className={cn('flex h-10 w-10 shrink-0 items-center justify-center', btnPrimary)}
              aria-label="Gửi bình luận"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>

      <GuestGateDialog open={gateOpen} onClose={() => setGateOpen(false)} action="bình luận" />
    </div>
  )
}
