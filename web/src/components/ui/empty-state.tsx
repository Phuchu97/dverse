'use client'

import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import { BlurText } from '@/components/react-bits'
import { btnPrimarySm } from '@/lib/button-styles'
import { cn } from '@/lib/utils'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description?: string
  action?: { label: string; href: string }
  onAction?: { label: string; onClick: () => void }
  className?: string
  animateTitle?: boolean
}

/** Empty state có composition thống nhất: icon trong đĩa accent + tiêu đề + CTA. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  onAction,
  className,
  animateTitle = true,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center rounded-xl bg-card/50 px-6 py-14 text-center ring-1 ring-border/40',
        className
      )}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 ring-1 ring-accent/15">
        <Icon className="h-6 w-6 text-accent" strokeWidth={1.5} aria-hidden />
      </span>
      {animateTitle ? (
        <BlurText
          as="h3"
          text={title}
          className="mt-5 text-base font-semibold tracking-tight"
          delay={50}
          animationFrom={{ filter: 'blur(6px)', opacity: 0, y: -10 }}
          animationTo={[
            { filter: 'blur(2px)', opacity: 0.7, y: 2 },
            { filter: 'blur(0px)', opacity: 1, y: 0 },
          ]}
          stepDuration={0.24}
        />
      ) : (
        <h3 className="mt-5 text-base font-semibold tracking-tight">{title}</h3>
      )}
      {description && (
        <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted">{description}</p>
      )}
      {action && (
        <Link
          href={action.href}
          className={cn('mt-6', btnPrimarySm)}
        >
          {action.label}
        </Link>
      )}
      {onAction && (
        <button
          type="button"
          onClick={onAction.onClick}
          className={cn('mt-6', btnPrimarySm)}
        >
          {onAction.label}
        </button>
      )}
    </div>
  )
}
