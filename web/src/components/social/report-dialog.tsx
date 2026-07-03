'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { appApi } from '@/lib/api/app'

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
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl bg-card p-5 ring-1 ring-border">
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
              className="w-full rounded-lg bg-accent py-2 text-sm font-medium text-background disabled:opacity-50"
            >
              {mutation.isPending ? 'Đang gửi...' : 'Gửi báo cáo'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
