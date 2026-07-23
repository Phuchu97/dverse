import Link from 'next/link'
import { ArrowUpRight, type LucideIcon } from 'lucide-react'
import { btnGhostPill } from '@/lib/button-styles'
import { cn } from '@/lib/utils'

type SectionHeadingProps = {
  eyebrow?: string
  title: string
  description?: string
  icon?: LucideIcon
  iconClassName?: string
  titleClassName?: string
  /** Thanh accent dọc trái title (ref Format/Following) */
  accentBar?: boolean
  href?: string
  linkLabel?: string
  className?: string
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  icon: Icon,
  iconClassName,
  titleClassName,
  accentBar = false,
  href,
  linkLabel = 'Xem tất cả',
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn('flex items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            {eyebrow}
          </p>
        )}
        <h2
          className={cn(
            'flex items-center gap-2.5 text-xl font-bold tracking-tight sm:text-2xl',
            titleClassName
          )}
        >
          {accentBar && (
            <span
              aria-hidden
              className="h-[1.05em] w-[3px] shrink-0 rounded-full bg-accent"
            />
          )}
          {Icon && (
            <Icon
              className={cn('h-5 w-5 shrink-0', iconClassName)}
              strokeWidth={2}
            />
          )}
          <span>{title}</span>
        </h2>
        {description && (
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">{description}</p>
        )}
      </div>
      {href && (
        <Link href={href} className={cn('group shrink-0', btnGhostPill)}>
          {linkLabel}
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            strokeWidth={1.5}
          />
        </Link>
      )}
    </div>
  )
}
