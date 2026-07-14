import { FilterX, SearchX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { BezelCard } from './bezel-card'

type CmsNoResultsStateProps = {
  /** Optional active search text shown as a chip */
  query?: string
  onClearFilters?: () => void
  clearLabel?: string
  title?: string
  description?: string
  className?: string
  plain?: boolean
}

export function CmsNoResultsState({
  query,
  onClearFilters,
  clearLabel,
  title,
  description,
  className,
  plain = false,
}: CmsNoResultsStateProps) {
  const { t } = useTranslation('common')
  const trimmed = query?.trim()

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
            <SearchX
              className='h-8 w-8 text-muted-foreground'
              strokeWidth={1.4}
            />
          </div>
        </div>

        <div className='grid max-w-sm gap-1.5'>
          <p className='text-lg font-medium tracking-tight'>
            {title ?? t('noResults.title')}
          </p>
          {description ? (
            <p className='text-sm leading-relaxed text-muted-foreground'>
              {description}
            </p>
          ) : null}
        </div>

        {trimmed ? (
          <div className='inline-flex max-w-full items-center gap-2 rounded-full bg-foreground/4 px-3 py-1.5 text-xs text-muted-foreground ring-1 ring-foreground/10'>
            <span className='shrink-0 tracking-wider uppercase opacity-70'>
              {t('search')}
            </span>
            <span className='truncate font-medium text-foreground/90'>
              "{trimmed}"
            </span>
          </div>
        ) : null}

        {onClearFilters ? (
          <Button
            type='button'
            variant='outline'
            className='px-5'
            onClick={onClearFilters}
          >
            <FilterX className='me-2 h-4 w-4' />
            {clearLabel ?? t('noResults.clearFilters')}
          </Button>
        ) : null}
      </div>
    </div>
  )

  if (plain) return content

  return <BezelCard innerClassName='p-0'>{content}</BezelCard>
}
