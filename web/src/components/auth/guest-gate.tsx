'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuthStore } from '@/stores/auth-store'

export function GuestGateDialog({
  open,
  onClose,
  action = 'tiếp tục',
}: {
  open: boolean
  onClose: () => void
  action?: string
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-xl bg-card p-6 ring-1 ring-border">
        <h3 className="text-lg font-semibold">Đăng nhập để {action}</h3>
        <p className="mt-2 text-sm text-muted">
          Tạo tài khoản miễn phí để lưu tiến độ, yêu thích và bình luận.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-border py-2 text-sm"
          >
            Để sau
          </button>
          <Link
            href="/dang-nhap"
            className="flex-1 rounded-lg bg-accent py-2 text-center text-sm font-medium text-background"
          >
            Đăng nhập
          </Link>
        </div>
      </div>
    </div>
  )
}

export function useGuestGate() {
  const isGuest = useAuthStore((s) => s.user?.isGuest ?? true)
  const [open, setOpen] = useState(false)

  const requireAuth = (callback: () => void) => {
    if (isGuest) {
      setOpen(true)
      return
    }
    callback()
  }

  return { open, setOpen, requireAuth, isGuest }
}
