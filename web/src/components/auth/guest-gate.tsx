'use client'

import Link from 'next/link'
import { btnPrimaryFull, btnSecondaryFull } from '@/lib/button-styles'
import { ModalOverlay } from '@/components/ui/modal-overlay'
import { useAuthStore } from '@/stores/auth-store'
import { cn } from '@/lib/utils'
import { useState } from 'react'

export function GuestGateDialog({
  open,
  onClose,
  action = 'tiếp tục',
}: {
  open: boolean
  onClose: () => void
  action?: string
}) {
  return (
    <ModalOverlay open={open} onClose={onClose} label={`Đăng nhập để ${action}`}>
      <div className="panel-enter relative z-10 w-full max-w-sm rounded-2xl bg-card/95 p-6 shadow-lift ring-1 ring-border/60 backdrop-blur-xl">
        <h3 className="text-lg font-semibold tracking-tight">Đăng nhập để {action}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Tạo tài khoản miễn phí để lưu tiến độ, yêu thích và bình luận.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className={cn('flex-1 py-2 text-sm', btnSecondaryFull)}
          >
            Để sau
          </button>
          <Link href="/dang-nhap" className={cn('flex-1 text-center py-2 text-sm', btnPrimaryFull)}>
            Đăng nhập
          </Link>
        </div>
      </div>
    </ModalOverlay>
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
