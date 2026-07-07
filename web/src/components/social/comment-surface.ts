import { cn } from '@/lib/utils'

/** Nền giấy sáng cố định — dùng cho khối bình luận trên page tối. */
export const commentSurfaceClass = cn(
  'rounded-xl border border-paper-border bg-paper p-4 text-paper-ink shadow-soft',
  '[&_.text-muted]:text-paper-muted',
  '[&_.text-foreground]:text-paper-ink'
)

export const commentInputClass = cn(
  'rounded-lg border border-paper-border bg-paper-input px-3 py-2 text-sm text-paper-ink',
  'outline-none placeholder:text-paper-faint focus:ring-1 focus:ring-accent'
)
