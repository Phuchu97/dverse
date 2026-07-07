import { getChapterStatusLabel } from '@/features/chapters/lib/chapter-workflow'
import { cn } from '@/lib/utils'

const toneMap: Record<string, string> = {
  ongoing: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  completed: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  hiatus: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  upcoming: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  draft: 'bg-muted text-muted-foreground',
  pending_review: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  approved: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  published: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  scheduled: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  hidden: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  active: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  inactive: 'bg-muted text-muted-foreground',
  suspended: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  banned: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  merged: 'bg-muted text-muted-foreground',
}

type StatusPillProps = {
  status: string
  className?: string
}

export function StatusPill({ status, className }: StatusPillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
        toneMap[status] ?? 'bg-muted text-muted-foreground',
        className
      )}
    >
      {getChapterStatusLabel(status)}
    </span>
  )
}
