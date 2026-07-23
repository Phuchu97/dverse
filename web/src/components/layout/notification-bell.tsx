'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { Bell, CheckCheck } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { cn } from '@/lib/utils'
import { useIsAuthenticated } from '@/stores/auth-store'
import type { AppNotification } from '@/lib/api/types'

const ICON_STROKE = 1.5

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'Vừa xong'
  if (mins < 60) return `${mins} phút trước`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} ngày trước`
  return new Date(iso).toLocaleDateString('vi-VN')
}

export function NotificationBell() {
  const isAuthenticated = useIsAuthenticated()
  const router = useRouter()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => appApi.listNotifications({ page: 1, limit: 15 }),
    enabled: isAuthenticated,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })

  const markReadMutation = useMutation({
    mutationFn: (payload: { ids?: string[]; all?: boolean }) =>
      appApi.markNotificationsRead(payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!isAuthenticated) return null

  const items = data?.items ?? []
  const unreadCount = data?.unreadCount ?? 0

  const handleItemClick = (item: AppNotification) => {
    setOpen(false)
    if (!item.readAt) {
      markReadMutation.mutate({ ids: [item.id] })
    }
    if (item.linkUrl) {
      if (item.linkUrl.startsWith('http')) {
        window.open(item.linkUrl, '_blank', 'noopener')
      } else {
        router.push(item.linkUrl)
      }
    }
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={
          unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : 'Thông báo'
        }
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'relative flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-border/40 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
          'hover:bg-foreground/[0.05] hover:ring-accent/25 active:scale-[0.95]',
          open && 'bg-foreground/[0.05] ring-accent/25'
        )}
      >
        <Bell className="h-4 w-4 text-muted" strokeWidth={ICON_STROKE} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[0.5625rem] font-semibold leading-none text-background ring-2 ring-background">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-[70] w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-card/95 shadow-lift ring-1 ring-border/60 backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-border/40 px-4 py-3">
            <span className="text-sm font-semibold">Thông báo</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markReadMutation.mutate({ all: true })}
                className="flex items-center gap-1 text-xs font-medium text-accent transition-opacity hover:opacity-80"
              >
                <CheckCheck className="h-3.5 w-3.5" strokeWidth={ICON_STROKE} />
                Đọc tất cả
              </button>
            )}
          </div>

          <div className="max-h-[24rem] overflow-y-auto overscroll-contain">
            {items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <Bell className="h-6 w-6 text-muted/60" strokeWidth={ICON_STROKE} />
                <p className="text-sm text-muted">Chưa có thông báo nào</p>
              </div>
            ) : (
              <ul>
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleItemClick(item)}
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors duration-200 hover:bg-foreground/[0.04]',
                        !item.readAt && 'bg-accent/[0.04]'
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                          item.readAt ? 'bg-border' : 'bg-accent'
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium leading-snug">
                          {item.title}
                        </span>
                        {item.body && (
                          <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted">
                            {item.body}
                          </span>
                        )}
                        <span className="mt-1 block text-[0.6875rem] text-muted/80">
                          {timeAgo(item.createdAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {items.length > 0 && (
            <div className="border-t border-border/40 px-4 py-2.5 text-center">
              <Link
                href="/tai-khoan"
                onClick={() => setOpen(false)}
                className="text-xs font-medium text-muted transition-colors hover:text-foreground"
              >
                Quản lý thông báo trong tài khoản
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
