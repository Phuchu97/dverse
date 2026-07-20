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
        'rounded-[1.75rem] bg-foreground/[0.03] p-1.5 ring-1 ring-foreground/[0.06]',
        className
      )}
    >
      <div
        className={cn(
          'rounded-[calc(1.75rem-0.375rem)] bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] dark:bg-card/78 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] dark:backdrop-blur-md',
          paddingMap[padding],
          innerClassName
        )}
      >
        {children}
      </div>
    </div>
  )
}
