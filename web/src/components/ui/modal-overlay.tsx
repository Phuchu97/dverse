'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { overlayModal } from '@/lib/overlays'
import { cn } from '@/lib/utils'

type ModalOverlayProps = {
  open: boolean
  onClose: () => void
  /** z-index layer — mặc định trên header (z-50) */
  zIndex?: number
  children: React.ReactNode
  className?: string
  /** aria-label cho dialog */
  label: string
}

/** Modal full-viewport qua portal — backdrop blur phủ cả navbar. */
export function ModalOverlay({
  open,
  onClose,
  zIndex = 100,
  children,
  className,
  label,
}: ModalOverlayProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open || !mounted) return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className={cn('fixed inset-0 flex items-center justify-center p-4', className)}
      style={{ zIndex }}
    >
      <button
        type="button"
        aria-label="Đóng"
        onClick={onClose}
        className={cn('overlay-enter absolute inset-0', overlayModal)}
      />
      {children}
    </div>,
    document.body
  )
}
