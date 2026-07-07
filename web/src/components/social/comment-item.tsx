'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Image from 'next/image'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Heart, MessageCircle, MoreHorizontal, Pencil, Trash2, Flag } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { resolveMediaUrl } from '@/lib/api/client'
import type { Comment } from '@/lib/api/types'
import { commentListPrefix, type CommentTarget } from '@/lib/comment-target'
import { useAuthStore } from '@/stores/auth-store'
import { GuestGateDialog, useGuestGate } from '@/components/auth/guest-gate'
import { ReportDialog } from './report-dialog'
import { btnPrimarySm } from '@/lib/button-styles'
import { commentInputClass } from '@/components/social/comment-surface'
import { cn } from '@/lib/utils'

function formatTime(iso: string) {
  const d = new Date(iso)
  const diff = Date.now() - d.getTime()
  if (diff < 60_000) return 'Vừa xong'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} phút trước`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} giờ trước`
  return d.toLocaleDateString('vi-VN')
}

type CommentItemProps = {
  comment: Comment
  target: CommentTarget
  isReply?: boolean
  inPaperSurface?: boolean
}

export function CommentItem({ comment, target, isReply, inPaperSurface }: CommentItemProps) {
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const { open: gateOpen, setOpen: setGateOpen, requireAuth } = useGuestGate()
  const [replying, setReplying] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [editing, setEditing] = useState(false)
  const [editText, setEditText] = useState(comment.content)
  const [menuOpen, setMenuOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [liked, setLiked] = useState(comment.userReacted ?? false)
  const [likeCount, setLikeCount] = useState(comment.reactionCount ?? 0)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: commentListPrefix(target) })

  const replyMutation = useMutation({
    mutationFn: (text: string) => appApi.createComment(target, text, comment.id),
    onSuccess: () => {
      setReplyText('')
      setReplying(false)
      invalidate()
    },
  })

  const handleReplySubmit = (e: FormEvent) => {
    e.preventDefault()
    const text = replyText.trim()
    if (!text || replyMutation.isPending) return
    requireAuth(() => replyMutation.mutate(text))
  }

  const editMutation = useMutation({
    mutationFn: () => appApi.updateComment(comment.id, editText),
    onSuccess: () => {
      setEditing(false)
      invalidate()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => appApi.deleteComment(comment.id),
    onSuccess: invalidate,
  })

  const likeMutation = useMutation({
    mutationFn: async () => {
      if (liked) {
        await appApi.removeReaction(comment.id)
        setLiked(false)
        setLikeCount((c) => Math.max(0, c - 1))
      } else {
        await appApi.addReaction(comment.id)
        setLiked(true)
        setLikeCount((c) => c + 1)
      }
    },
  })

  const isOwn = user?.id === comment.userId
  const menuItemClass = (danger?: boolean) =>
    cn(
      'flex w-full items-center gap-2 px-3 py-1.5 transition-colors',
      danger && (inPaperSurface ? 'text-red-600' : 'text-red-400'),
      inPaperSurface
        ? danger
          ? 'hover:bg-red-500/10'
          : 'hover:bg-black/[0.06]'
        : danger
          ? 'hover:bg-red-500/10'
          : 'hover:bg-foreground/[0.06]'
    )

  return (
    <div
      className={cn(
        'group',
        isReply &&
          cn('ml-8 border-l-2 pl-3', inPaperSurface ? 'border-paper-border' : 'border-border/50')
      )}
    >
      <div className="flex gap-3">
        <div
          className={cn(
            'relative h-8 w-8 shrink-0 overflow-hidden rounded-full',
            inPaperSurface ? 'bg-paper-input ring-1 ring-paper-border' : 'bg-card'
          )}
        >
          {comment.avatarUrl ? (
            <Image
              src={resolveMediaUrl(comment.avatarUrl)}
              alt=""
              fill
              className="object-cover"
              unoptimized
            />
          ) : (
            <div
              className={cn(
                'flex h-full w-full items-center justify-center text-xs',
                inPaperSurface ? 'text-paper-muted' : 'text-muted'
              )}
            >
              {(comment.nickname ?? '?')[0]?.toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className={cn('text-sm font-medium', inPaperSurface && 'text-paper-ink')}>
                {comment.nickname ?? 'Ẩn danh'}
              </span>
              <span className={cn('ml-2 text-xs', inPaperSurface ? 'text-paper-muted' : 'text-muted')}>{formatTime(comment.createdAt)}</span>
            </div>
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Tùy chọn bình luận"
                aria-expanded={menuOpen}
                className={cn(
                  'rounded p-1 transition-opacity focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100',
                  inPaperSurface
                    ? 'text-paper-muted hover:bg-paper-input'
                    : 'text-muted hover:bg-card'
                )}
              >
                <MoreHorizontal className="h-4 w-4" strokeWidth={1.5} />
              </button>
              {menuOpen && (
                <div
                  className={cn(
                    'panel-enter absolute right-0 z-10 mt-1 w-36 rounded-lg border py-1 text-sm shadow-lift',
                    inPaperSurface
                      ? 'border-paper-border bg-paper-input text-paper-ink'
                      : 'border-border bg-card'
                  )}
                >
                  {isOwn && (
                    <>
                      <button
                        type="button"
                        className={menuItemClass()}
                        onClick={() => {
                          setEditing(true)
                          setMenuOpen(false)
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" /> Sửa
                      </button>
                      <button
                        type="button"
                        className={menuItemClass(true)}
                        onClick={() => {
                          deleteMutation.mutate()
                          setMenuOpen(false)
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Xóa
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className={menuItemClass()}
                    onClick={() => {
                      setReportOpen(true)
                      setMenuOpen(false)
                    }}
                  >
                    <Flag className="h-3.5 w-3.5" /> Báo cáo
                  </button>
                </div>
              )}
            </div>
          </div>

          {editing ? (
            <div className="mt-2 space-y-2">
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className={cn(
                  'w-full rounded-lg px-3 py-2 text-sm',
                  inPaperSurface
                    ? commentInputClass
                    : 'border border-border bg-background'
                )}
                rows={2}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => editMutation.mutate()}
                  className={btnPrimarySm}
                >
                  Lưu
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="text-xs text-muted"
                >
                  Hủy
                </button>
              </div>
            </div>
          ) : (
            <p className={cn('mt-1 text-sm leading-relaxed', inPaperSurface && 'text-paper-ink')}>
              {comment.content}
            </p>
          )}

          <div className="mt-2 flex items-center gap-4">
            <button
              type="button"
              onClick={() => requireAuth(() => likeMutation.mutate())}
                className={cn(
                  'flex items-center gap-1 text-xs transition-colors',
                  liked ? 'text-accent' : inPaperSurface ? 'text-paper-muted hover:text-paper-ink' : 'text-muted hover:text-accent'
                )}
            >
              <Heart className={cn('h-3.5 w-3.5', liked && 'fill-current')} />
              {likeCount > 0 && likeCount}
            </button>
            {!isReply && (
              <button
                type="button"
                onClick={() => requireAuth(() => setReplying((r) => !r))}
                className={cn(
                  'flex items-center gap-1 text-xs',
                  inPaperSurface ? 'text-paper-muted hover:text-paper-ink' : 'text-muted hover:text-foreground'
                )}
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Trả lời
              </button>
            )}
          </div>

          {replying && (
            <form onSubmit={handleReplySubmit} className="mt-3 flex gap-2">
              <input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Viết trả lời..."
                className={cn('flex-1', inPaperSurface ? commentInputClass : 'rounded-lg border border-border bg-background px-3 py-2 text-sm')}
              />
              <button
                type="submit"
                disabled={replyMutation.isPending || !replyText.trim()}
                className={btnPrimarySm}
              >
                Gửi
              </button>
            </form>
          )}

          {comment.replies && comment.replies.length > 0 && (
            <div className="mt-3 space-y-3">
              {comment.replies.map((r) => (
                <CommentItem key={r.id} comment={r} target={target} isReply inPaperSurface={inPaperSurface} />
              ))}
            </div>
          )}
        </div>
      </div>

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        entityType="comment"
        entityId={comment.id}
      />
      <GuestGateDialog open={gateOpen} onClose={() => setGateOpen(false)} action="tương tác" />
    </div>
  )
}
