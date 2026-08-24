'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ReaderAction = {
  icon: LucideIcon
  label: string
  onClick: () => void
  /** Đang bật (đã theo dõi / đã đánh giá…) — tô accent */
  active?: boolean
  /** Ẩn action khỏi rail (vd: novel không cần cài đặt ảnh) */
  hidden?: boolean
}

type ReaderActionRailProps = {
  actions: ReaderAction[]
  hidden?: boolean
}

/**
 * Cột tác vụ nhanh bên phải màn hình đọc: theo dõi, đánh giá, bình luận,
 * chọn chương, cài đặt, báo lỗi.
 *
 * Để ngay trong reader vì đây đều là việc người ta muốn làm *khi đang đọc* —
 * trước đây phải thoát về trang truyện mới làm được. Thu gọn được để không che
 * tranh: trên mobile nội dung tràn hết chiều ngang nên rail luôn nằm trên ảnh.
 */
export function ReaderActionRail({ actions, hidden = false }: ReaderActionRailProps) {
  const [collapsed, setCollapsed] = useState(false)
  const visible = actions.filter((a) => !a.hidden)

  if (visible.length === 0) return null

  return (
    <div
      className={cn(
        'fixed right-0 top-1/2 z-40 flex -translate-y-1/2 items-center',
        'transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
        hidden && 'pointer-events-none opacity-0'
      )}
    >
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Mở thanh tác vụ' : 'Thu gọn thanh tác vụ'}
        className={cn(
          'flex h-10 w-5 items-center justify-center rounded-l-lg text-muted',
          'bg-background/70 ring-1 ring-border/40 backdrop-blur-md',
          'transition-colors duration-300 hover:text-foreground'
        )}
      >
        {collapsed ? (
          <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2} />
        ) : (
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
        )}
      </button>

      <div
        className={cn(
          'overflow-hidden transition-[max-width,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
          collapsed ? 'max-w-0 opacity-0' : 'max-w-[6rem] opacity-100'
        )}
      >
        <div className="flex flex-col gap-0.5 rounded-l-2xl bg-background/70 py-2 pl-1.5 pr-1 ring-1 ring-border/40 backdrop-blur-md">
          {visible.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              aria-label={action.label}
              aria-pressed={action.active}
              className={cn(
                'group flex w-[3.75rem] flex-col items-center gap-0.5 rounded-xl px-1 py-2',
                'transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.94]',
                action.active
                  ? 'text-accent'
                  : 'text-muted hover:bg-foreground/[0.06] hover:text-foreground'
              )}
            >
              <action.icon
                className="h-[1.125rem] w-[1.125rem]"
                strokeWidth={1.75}
                fill={action.active ? 'currentColor' : 'none'}
                fillOpacity={action.active ? 0.2 : 0}
              />
              <span className="text-[9px] font-medium leading-tight tracking-tight">
                {action.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
