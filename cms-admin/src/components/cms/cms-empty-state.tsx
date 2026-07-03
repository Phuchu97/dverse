import { cn } from '@/lib/utils'
import { illustrationSrc, type CmsIllustrationKey } from '@/lib/illustrations'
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
        'flex min-h-56 items-center gap-8',
        vertical ? 'flex-col py-6 text-center' : 'flex-col py-8 md:flex-row md:py-6',
        plain && 'min-h-0',
        className
      )}
    >
      <div
        className={cn(
          'relative shrink-0 overflow-hidden rounded-2xl',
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
          'flex flex-col gap-3',
          vertical ? 'items-center' : 'items-start'
        )}
      >
        <p className='text-lg font-medium tracking-tight'>{title}</p>
        {description ? (
          <p className='max-w-md text-sm text-muted-foreground'>{description}</p>
        ) : null}
        {action}
      </div>
    </div>
  )

  if (plain) return content

  return <BezelCard innerClassName={cn('p-0')}>{content}</BezelCard>
}
