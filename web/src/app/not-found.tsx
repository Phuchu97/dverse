import Link from 'next/link'
import { BookX, Home, Search } from 'lucide-react'
import { btnPrimarySm, btnSecondary } from '@/lib/button-styles'
import { CONTENT_SHELL } from '@/lib/layout'
import { cn } from '@/lib/utils'

export default function NotFound() {
  return (
    <div className={cn(CONTENT_SHELL, 'flex flex-1 items-center justify-center py-16')}>
      <div className="flex w-full max-w-md flex-col items-center rounded-2xl bg-card/50 px-6 py-14 text-center ring-1 ring-border/40">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 ring-1 ring-accent/15">
          <BookX className="h-7 w-7 text-accent" strokeWidth={1.5} aria-hidden />
        </span>
        <p className="mt-6 font-mono text-xs tracking-[0.2em] text-muted">404</p>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">Không tìm thấy trang</h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
          Trang bạn tìm có thể đã bị gỡ hoặc đường dẫn không đúng.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className={cn('gap-2', btnPrimarySm)}>
            <Home className="h-3.5 w-3.5" strokeWidth={1.5} />
            Trang chủ
          </Link>
          <Link
            href="/tim-kiem"
            className={cn('gap-2 rounded-full px-5 py-2 text-sm font-medium', btnSecondary)}
          >
            <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
            Tìm truyện
          </Link>
        </div>
      </div>
    </div>
  )
}
