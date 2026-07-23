'use client'

import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { MessageSquare, Send, X } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { GuestGateDialog, useGuestGate } from '@/components/auth/guest-gate'
import { CommentList } from '@/components/social/comment-list'
import { btnPrimary, btnTabActive, btnTabInactive } from '@/lib/button-styles'
import { commentListPrefix } from '@/lib/comment-target'
import { useCommentList } from '@/hooks/use-comment-list'
import { commentInputClass, commentSurfaceClass } from '@/components/social/comment-surface'
import { prefersReducedMotion } from '@/lib/gsap/presets'
import { cn } from '@/lib/utils'
import { overlayModal } from '@/lib/overlays'

gsap.registerPlugin(useGSAP)

const SHEET_EASE_IN = 'power3.out'
const SHEET_EASE_OUT = 'power2.in'
const BACKDROP_EASE_IN = 'power2.out'
const BACKDROP_EASE_OUT = 'power2.in'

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
  const [isPresent, setIsPresent] = useState(open)
  const queryClient = useQueryClient()
  const { open: gateOpen, setOpen: setGateOpen, requireAuth } = useGuestGate()

  const rootRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLButtonElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)

  const {
    items,
    total,
    hasMore,
    isLoading,
    isFetchingNextPage,
    fetchNextPage,
  } = useCommentList(target, sort, open || isPresent)

  useLayoutEffect(() => {
    if (open) setIsPresent(true)
  }, [open])

  useGSAP(
    (_ctx, contextSafe) => {
      const backdrop = backdropRef.current
      const sheet = sheetRef.current
      if (!backdrop || !sheet) return

      gsap.killTweensOf([backdrop, sheet])

      const finishClose = contextSafe(() => {
        setIsPresent(false)
      })

      if (prefersReducedMotion()) {
        gsap.set(backdrop, { opacity: open ? 1 : 0 })
        gsap.set(sheet, { y: open ? 0 : '100%' })
        if (!open) finishClose()
        return
      }

      if (open) {
        gsap.set(backdrop, { opacity: 0 })
        gsap.set(sheet, { y: '100%' })

        gsap
          .timeline({ defaults: { ease: SHEET_EASE_IN } })
          .to(backdrop, { opacity: 1, duration: 0.28, ease: BACKDROP_EASE_IN }, 0)
          .to(sheet, { y: '0%', duration: 0.46, ease: SHEET_EASE_IN }, 0)
      } else {
        gsap
          .timeline({
            onComplete: finishClose,
          })
          .to(sheet, { y: '100%', duration: 0.34, ease: SHEET_EASE_OUT }, 0)
          .to(backdrop, { opacity: 0, duration: 0.28, ease: BACKDROP_EASE_OUT }, 0.06)
      }
    },
    {
      scope: rootRef,
      dependencies: [open],
      revertOnUpdate: false,
    }
  )

  useLayoutEffect(() => {
    if (!isPresent) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [isPresent])

  const requestClose = () => {
    if (!open) return
    onClose()
  }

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

  if (!isPresent && !open) return null

  return (
    <>
      <div
        ref={rootRef}
        role="dialog"
        aria-modal="true"
        aria-label="Bình luận"
        className="fixed inset-0 z-50 flex flex-col justify-end"
        onKeyDown={(e) => {
          if (e.key === 'Escape') requestClose()
        }}
      >
        <button
          ref={backdropRef}
          type="button"
          aria-label="Đóng bình luận"
          onClick={requestClose}
          className={cn('absolute inset-0 opacity-0', overlayModal)}
        />
        <div
          ref={sheetRef}
          className="relative flex max-h-[85vh] w-full translate-y-full flex-col rounded-t-2xl bg-card shadow-lift ring-1 ring-border ring-b-0 will-change-transform"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h3 className="font-medium">
              Bình luận {!isLoading && total > 0 && `(${total})`}
            </h3>
            <button
              type="button"
              onClick={requestClose}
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
