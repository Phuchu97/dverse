import { ChevronLeftIcon, ChevronRightIcon } from '@radix-ui/react-icons'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { cn, getPageNumbers } from '@/lib/utils'

type Props = {
  page: number
  pageSize: number
  total: number
  label?: string
  onPageChange: (page: number) => void
  className?: string
}

export function CmsTablePagination({
  page,
  pageSize,
  total,
  label,
  onPageChange,
  className,
}: Props) {
  const { t } = useTranslation('components', { keyPrefix: 'cmsTablePagination' })
  const resolvedLabel = label ?? t('defaultLabel')
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const pageNumbers = getPageNumbers(page, pageCount)

  if (total === 0) return null

  return (
    <div
      className={cn(
        'flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <p className='text-sm text-muted-foreground'>
        <span className='font-mono tabular-nums'>{total.toLocaleString()}</span>{' '}
        {resolvedLabel}
      </p>

      <nav aria-label='Pagination' className='flex items-center gap-1'>
        <Button
          type='button'
          variant='outline'
          size='icon'
          className='h-8 w-8 shrink-0 rounded-full transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]'
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label={t('prevPage')}
        >
          <ChevronLeftIcon className='h-4 w-4' />
        </Button>

        <div className='flex items-center gap-0.5 px-0.5'>
          {pageNumbers.map((pageNumber, index) =>
            pageNumber === '...' ? (
              <span
                key={`ellipsis-${index}`}
                className='flex h-8 min-w-8 items-center justify-center px-1 font-mono text-sm tabular-nums text-muted-foreground'
                aria-hidden
              >
                …
              </span>
            ) : (
              <Button
                key={pageNumber}
                type='button'
                variant={page === pageNumber ? 'default' : 'outline'}
                size='icon'
                className={cn(
                  'h-8 min-w-8 rounded-full px-2 font-mono text-sm tabular-nums transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]',
                  page !== pageNumber &&
                    'border-transparent bg-transparent hover:bg-foreground/[0.06]'
                )}
                onClick={() => onPageChange(Number(pageNumber))}
                aria-label={t('page', { page: pageNumber })}
                aria-current={page === pageNumber ? 'page' : undefined}
              >
                {pageNumber}
              </Button>
            )
          )}
        </div>

        <Button
          type='button'
          variant='outline'
          size='icon'
          className='h-8 w-8 shrink-0 rounded-full transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]'
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
          aria-label={t('nextPage')}
        >
          <ChevronRightIcon className='h-4 w-4' />
        </Button>
      </nav>
    </div>
  )
}
