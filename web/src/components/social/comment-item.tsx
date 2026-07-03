'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Heart, MessageCircle, MoreHorizontal, Pencil, Trash2, Flag } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { resolveMediaUrl } from '@/lib/api/client'
import type { Comment } from '@/lib/api/types'
import { useAuthStore } from '@/stores/auth-store'
import { GuestGateDialog, useGuestGate } from '@/components/auth/guest-gate'
import { ReportDialog } from './report-dialog'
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
  chapterId: string
  isReply?: boolean
}

export function CommentItem({ comment, chapterId, isReply }: CommentItemProps) {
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

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['comments', chapterId] })

  const replyMutation = useMutation({
    mutationFn: () => appApi.createComment(chapterId, replyText, comment.id),
    onSuccess: () => {
      setReplyText('')
      setReplying(false)
      invalidate()
    },
  })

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

  return (
    <div className={cn('group', isReply && 'ml-8 border-l-2 border-border/50 pl-3')}>
      <div className="flex gap-3">
        <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-card">
          {comment.avatarUrl ? (
            <Image
              src={resolveMediaUrl(comment.avatarUrl)}
              alt=""
              fill
              className="object-cover"
              unoptimized
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-muted">
              {(comment.nickname ?? '?')[0]?.toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-sm font-medium">{comment.nickname ?? 'Ẩn danh'}</span>
              <span className="ml-2 text-xs text-muted">{formatTime(comment.createdAt)}</span>
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="rounded p-1 text-muted opacity-0 transition-opacity hover:bg-card group-hover:opacity-100"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 z-10 mt-1 w-36 rounded-lg border border-border bg-card py-1 text-sm shadow-lg">
                  {isOwn && (
                    <>
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-background"
                        onClick={() => {
                          setEditing(true)
                          setMenuOpen(false)
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" /> Sửa
                      </button>
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-1.5 text-red-400 hover:bg-background"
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
                    className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-background"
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
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                rows={2}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => editMutation.mutate()}
                  className="rounded-lg bg-accent px-3 py-1 text-xs text-background"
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
            <p className="mt-1 text-sm leading-relaxed">{comment.content}</p>
          )}

          <div className="mt-2 flex items-center gap-4">
            <button
              type="button"
              onClick={() => requireAuth(() => likeMutation.mutate())}
              className={cn(
                'flex items-center gap-1 text-xs transition-colors',
                liked ? 'text-accent' : 'text-muted hover:text-accent'
              )}
            >
              <Heart className={cn('h-3.5 w-3.5', liked && 'fill-current')} />
              {likeCount > 0 && likeCount}
            </button>
            {!isReply && (
              <button
                type="button"
                onClick={() => requireAuth(() => setReplying((r) => !r))}
                className="flex items-center gap-1 text-xs text-muted hover:text-foreground"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Trả lời
              </button>
            )}
          </div>

          {replying && (
            <div className="mt-3 flex gap-2">
              <input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Viết trả lời..."
                className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => replyText.trim() && replyMutation.mutate()}
                className="rounded-lg bg-accent px-3 text-sm text-background"
              >
                Gửi
              </button>
            </div>
          )}

          {comment.replies && comment.replies.length > 0 && (
            <div className="mt-3 space-y-3">
              {comment.replies.map((r) => (
                <CommentItem key={r.id} comment={r} chapterId={chapterId} isReply />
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
