'use client'

import { RefreshCw, WifiOff } from 'lucide-react'
import { cn } from '@/lib/utils'

type ErrorStateProps = {
  title?: string
  description?: string
  onRetry?: () => void
  retrying?: boolean
  className?: string
}

/** Error state inline + nút thử lại — dùng cho mọi query lỗi. */
export function ErrorState({
  title = 'Không tải được dữ liệu',
  description = 'Kết nối gián đoạn hoặc máy chủ đang bận. Thử lại sau ít phút.',
  onRetry,
  retrying,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center rounded-xl bg-card/50 px-6 py-12 text-center ring-1 ring-border/40',
        className
      )}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/10 ring-1 ring-danger/15">
        <WifiOff className="h-5 w-5 text-danger" strokeWidth={1.5} aria-hidden />
      </span>
      <h3 className="mt-4 text-base font-semibold tracking-tight">{title}</h3>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium ring-1 ring-border transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:ring-accent/40 hover:text-accent active:scale-[0.97] disabled:opacity-50"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', retrying && 'animate-spin')} strokeWidth={1.5} />
          {retrying ? 'Đang thử lại...' : 'Thử lại'}
        </button>
      )}
    </div>
  )
}
