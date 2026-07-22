import { cn } from '@/lib/utils'

type BezelCardProps = {
  children: React.ReactNode
  className?: string
  innerClassName?: string
  padding?: 'sm' | 'md' | 'lg'
}

const paddingMap = {
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
}

export function BezelCard({
  children,
  className,
  innerClassName,
  padding = 'md',
}: BezelCardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border/55 bg-card shadow-sm',
        'dark:rounded-[1.75rem] dark:border-0 dark:bg-foreground/[0.03] dark:p-1.5 dark:shadow-none dark:ring-1 dark:ring-foreground/[0.06]',
        className
      )}
    >
      <div
        className={cn(
          paddingMap[padding],
          'rounded-2xl bg-card',
          'dark:rounded-[calc(1.75rem-0.375rem)] dark:bg-card/78 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] dark:backdrop-blur-md',
          innerClassName
        )}
      >
        {children}
      </div>
    </div>
  )
}
