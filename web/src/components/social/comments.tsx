'use client'

import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { MessageSquare, Send, X } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { GuestGateDialog, useGuestGate } from '@/components/auth/guest-gate'
import { CommentList } from '@/components/social/comment-list'
import { btnPrimary, btnTabActive, btnTabInactive } from '@/lib/button-styles'
import { commentListPrefix } from '@/lib/comment-target'
import { useCommentList } from '@/hooks/use-comment-list'
import { commentInputClass, commentSurfaceClass } from '@/components/social/comment-surface'
import { cn } from '@/lib/utils'
import { overlayModal } from '@/lib/overlays'

type CommentPanelProps = {
  chapterId: string
  open: boolean
  onClose: () => void
}

export function CommentPanel({ chapterId, open, onClose }: CommentPanelProps) {
  const target = { scope: 'chapter' as const, id: chapterId }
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
  } = useCommentList(target, sort, open)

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

  if (!open) return null

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Bình luận"
        className="fixed inset-0 z-50 flex flex-col justify-end sm:justify-center sm:p-4"
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose()
        }}
      >
        <button
          type="button"
          aria-label="Đóng bình luận"
          onClick={onClose}
          className={cn('overlay-enter absolute inset-0', overlayModal)}
        />
        <div className="sheet-enter relative flex max-h-[85vh] w-full flex-col rounded-t-2xl bg-card shadow-lift ring-1 ring-border sm:mx-auto sm:max-w-lg sm:rounded-2xl">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h3 className="font-medium">
              Bình luận {!isLoading && total > 0 && `(${total})`}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
            >
              <X className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>

          <div className="flex gap-2 border-b border-border px-4 py-2">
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

          <div className={cn('flex-1 overflow-y-auto p-4', commentSurfaceClass)}>
            <CommentList
              target={target}
              items={items}
              total={total}
              hasMore={hasMore}
              isLoading={isLoading}
              isFetchingNextPage={isFetchingNextPage}
              onLoadMore={() => fetchNextPage()}
              emptyIcon={MessageSquare}
              emptyDescription="Hãy là người đầu tiên chia sẻ cảm nhận về chương này."
              emptyClassName="border-0 bg-transparent py-8"
              inPaperSurface
            />
          </div>

          <form onSubmit={handleSubmit} className="border-t border-paper-border bg-paper p-4">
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
                className={cn('flex h-10 w-10 items-center justify-center', btnPrimary)}
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </div>

      <GuestGateDialog open={gateOpen} onClose={() => setGateOpen(false)} action="bình luận" />
    </>
  )
}
