import { cn } from '@/lib/utils'
import { getChapterStatusLabel } from '@/features/chapters/lib/chapter-workflow'

/**
 * Tông trạng thái — text đậm hơn + ring inset để pill đứng nét trên nền giấy,
 * không dùng violet (ngoài palette Ink & Paper); lagoon = đã duyệt/hoàn thành.
 */
const tone = {
  positive:
    'bg-emerald-600/10 text-emerald-800 ring-emerald-600/25 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20',
  brand:
    'bg-primary/10 text-primary ring-primary/25 dark:bg-primary/10 dark:text-primary dark:ring-primary/25',
  caution:
    'bg-amber-600/10 text-amber-800 ring-amber-600/25 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20',
  upcoming:
    'bg-sky-600/10 text-sky-800 ring-sky-600/25 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-400/20',
  negative:
    'bg-rose-600/10 text-rose-800 ring-rose-600/25 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/20',
  neutral: 'bg-muted text-muted-foreground ring-border',
}

const toneMap: Record<string, string> = {
  ongoing: tone.positive,
  completed: tone.brand,
  hiatus: tone.caution,
  upcoming: tone.upcoming,
  draft: tone.neutral,
  pending_review: tone.caution,
  approved: tone.brand,
  published: tone.positive,
  scheduled: tone.upcoming,
  hidden: tone.negative,
  active: tone.positive,
  inactive: tone.neutral,
  suspended: tone.caution,
  banned: tone.negative,
  merged: tone.neutral,
}

type StatusPillProps = {
  status: string
  className?: string
}

export function StatusPill({ status, className }: StatusPillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums ring-1 ring-inset transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
        toneMap[status] ?? tone.neutral,
        className
      )}
    >
      {getChapterStatusLabel(status)}
    </span>
  )
}
