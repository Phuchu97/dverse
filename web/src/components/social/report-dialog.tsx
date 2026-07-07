'use client'

import { useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { btnPrimaryFull } from '@/lib/button-styles'
import { overlayModal } from '@/lib/overlays'
import { cn } from '@/lib/utils'

const REASONS = [
  { value: 'spam', label: 'Spam / quảng cáo' },
  { value: 'harassment', label: 'Quấy rối / xúc phạm' },
  { value: 'copyright', label: 'Vi phạm bản quyền' },
  { value: 'inappropriate', label: 'Nội dung không phù hợp' },
  { value: 'other', label: 'Khác' },
] as const

type ReportDialogProps = {
  open: boolean
  onClose: () => void
  entityType: 'comment' | 'series' | 'chapter'
  entityId: string
}

export function ReportDialog({ open, onClose, entityType, entityId }: ReportDialogProps) {
  const [reason, setReason] = useState<string>(REASONS[0].value)
  const [description, setDescription] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const mutation = useMutation({
    mutationFn: () =>
      appApi.createReport({
        entityType,
        entityId,
        reason,
        description: description.trim() || undefined,
      }),
    onSuccess: () => {
      setDone(true)
      setTimeout(() => {
        onClose()
        setDone(false)
        setDescription('')
        setReason(REASONS[0].value)
      }, 1500)
    },
  })

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Báo cáo vi phạm"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Đóng"
        onClick={onClose}
        className={cn('overlay-enter absolute inset-0', overlayModal)}
      />
      <div className="panel-enter relative w-full max-w-md rounded-2xl bg-card p-5 shadow-lift ring-1 ring-border">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Báo cáo vi phạm</h3>
          <button type="button" onClick={onClose} className="text-muted hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        {done ? (
          <p className="mt-4 text-sm text-accent">Đã gửi báo cáo. Cảm ơn bạn!</p>
        ) : (
          <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              mutation.mutate()
            }}
          >
            <div>
              <label className="text-sm text-muted">Loại vi phạm</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              >
                {REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm text-muted">Mô tả (tùy chọn, tối đa 500 ký tự)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, 500))}
                rows={3}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="Mô tả chi tiết..."
              />
            </div>
            {mutation.isError && (
              <p className="text-sm text-red-400">Không thể gửi báo cáo. Vui lòng thử lại.</p>
            )}
            <button
              type="submit"
              disabled={mutation.isPending}
              className={btnPrimaryFull}
            >
              {mutation.isPending ? 'Đang gửi...' : 'Gửi báo cáo'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
