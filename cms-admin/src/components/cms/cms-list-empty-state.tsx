import { Inbox } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { BezelCard } from './bezel-card'

type CmsListEmptyStateProps = {
  title?: string
  description?: string
  action?: React.ReactNode
  className?: string
  plain?: boolean
}

/** Generic empty catalog / list (no active search filters). */
export function CmsListEmptyState({
  title,
  description,
  action,
  className,
  plain = false,
}: CmsListEmptyStateProps) {
  const { t } = useTranslation('common')

  const content = (
    <div
      className={cn(
        'relative flex min-h-72 flex-col items-center justify-center overflow-hidden px-6 py-14 text-center',
        className
      )}
    >
      <div
        aria-hidden
        className='pointer-events-none absolute inset-0'
        style={{
          background:
            'radial-gradient(ellipse at center, color-mix(in oklab, var(--primary) 10%, transparent), transparent 62%)',
        }}
      />
      <div
        aria-hidden
        className='pointer-events-none absolute inset-0 mask-[radial-gradient(ellipse_at_center,black,transparent_70%)] opacity-30'
        style={{
          backgroundImage:
            'linear-gradient(color-mix(in oklab, var(--foreground) 5%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklab, var(--foreground) 5%, transparent) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className='relative flex flex-col items-center gap-5'>
        <div className='relative'>
          <div
            aria-hidden
            className='absolute -inset-4 rounded-full bg-primary/10 blur-2xl'
          />
          <div className='relative flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-[1.35rem] bg-card/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-foreground/10'>
            <Inbox
              className='h-8 w-8 text-muted-foreground'
              strokeWidth={1.4}
            />
          </div>
        </div>

        <div className='grid max-w-sm gap-1.5'>
          <p className='text-lg font-medium tracking-tight'>
            {title ?? t('emptyList.title')}
          </p>
          {description ? (
            <p className='text-sm leading-relaxed text-muted-foreground'>
              {description}
            </p>
          ) : null}
        </div>

        {action}
      </div>
    </div>
  )

  if (plain) return content

  return <BezelCard innerClassName='p-0'>{content}</BezelCard>
}
