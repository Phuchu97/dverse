import { illustrationSrc, type CmsIllustrationKey } from '@/lib/illustrations'
import { cn } from '@/lib/utils'
import { BezelCard } from './bezel-card'

type CmsEmptyStateProps = {
  illustration: CmsIllustrationKey
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
  layout?: 'horizontal' | 'vertical'
  plain?: boolean
}

export function CmsEmptyState({
  illustration,
  title,
  description,
  action,
  className,
  layout = 'horizontal',
  plain = false,
}: CmsEmptyStateProps) {
  const vertical = layout === 'vertical'

  const content = (
    <div
      className={cn(
        'relative flex min-h-64 items-center gap-8 overflow-hidden',
        vertical
          ? 'flex-col px-6 py-10 text-center'
          : 'flex-col px-6 py-10 md:flex-row md:px-8 md:py-8',
        plain && 'min-h-0',
        className
      )}
    >
      <div
        aria-hidden
        className='pointer-events-none absolute inset-0'
        style={{
          background:
            'radial-gradient(ellipse at 30% 40%, color-mix(in oklab, var(--primary) 10%, transparent), transparent 60%)',
        }}
      />
      <div
        className={cn(
          'relative shrink-0 overflow-hidden rounded-2xl ring-1 ring-foreground/10',
          vertical ? 'h-36 w-36' : 'h-40 w-full md:h-48 md:w-72'
        )}
      >
        <img
          src={illustrationSrc(illustration)}
          alt=''
          className='h-full w-full object-cover object-center'
          loading='lazy'
        />
      </div>
      <div
        className={cn(
          'relative flex flex-col gap-3',
          vertical ? 'items-center' : 'items-start'
        )}
      >
        <p className='text-lg font-medium tracking-tight'>{title}</p>
        {description ? (
          <p className='max-w-md text-sm leading-relaxed text-muted-foreground'>
            {description}
          </p>
        ) : null}
        {action}
      </div>
    </div>
  )

  if (plain) return content

  return <BezelCard innerClassName={cn('p-0')}>{content}</BezelCard>
}
