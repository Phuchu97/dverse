import { cn } from '@/lib/utils'

type CmsPageHeaderProps = {
  eyebrow?: string
  title: string
  description?: string
  actions?: React.ReactNode
  className?: string
}

export function CmsPageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: CmsPageHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-6 md:flex-row md:items-end md:justify-between',
        className
      )}
    >
      <div className='max-w-2xl space-y-3'>
        {eyebrow && (
          <span className='inline-flex rounded-full bg-foreground/[0.04] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground'>
            {eyebrow}
          </span>
        )}
        <h1 className='text-balance text-3xl font-semibold tracking-tight md:text-4xl'>
          {title}
        </h1>
        {description && (
          <p className='max-w-[65ch] text-base leading-relaxed text-muted-foreground'>
            {description}
          </p>
        )}
      </div>
      {actions && <div className='flex flex-wrap items-center gap-2'>{actions}</div>}
    </div>
  )
}
