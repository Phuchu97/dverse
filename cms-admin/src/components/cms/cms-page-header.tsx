import { cn } from '@/lib/utils'
import { resolveMediaUrl } from '@/lib/media-url'

type CmsPageHeaderProps = {
  eyebrow?: string
  title: string
  description?: string
  thumbnailUrl?: string | null
  thumbnailAlt?: string
  actions?: React.ReactNode
  className?: string
}

export function CmsPageHeader({
  eyebrow,
  title,
  description,
  thumbnailUrl,
  thumbnailAlt,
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
      <div className='flex max-w-2xl items-start gap-4 md:gap-5'>
        {thumbnailUrl ? (
          <div className='shrink-0 rounded-[1rem] bg-foreground/[0.04] p-1 ring-1 ring-foreground/10'>
            <img
              src={resolveMediaUrl(thumbnailUrl)}
              alt={thumbnailAlt ?? ''}
              className='aspect-[2/3] h-24 w-auto rounded-[calc(1rem-0.25rem)] object-cover shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)] md:h-28'
            />
          </div>
        ) : null}
        <div className='min-w-0 space-y-3'>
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
      </div>
      {actions && <div className='flex flex-wrap items-center gap-2'>{actions}</div>}
    </div>
  )
}
