import { Link } from '@tanstack/react-router'
import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Chapter } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { BezelCard } from '@/components/cms/bezel-card'
import { CmsListEmptyState } from '@/components/cms/cms-list-empty-state'
import { StatusPill } from '@/components/cms/status-pill'

type Props = {
  items: Chapter[]
  loading?: boolean
}

export function PendingReviewsPanel({ items, loading }: Props) {
  const { t } = useTranslation('dashboard')
  const { t: tc } = useTranslation('common')

  return (
    <BezelCard padding='sm' innerClassName='p-0'>
      <div className='border-b border-border/40 px-5 py-5 sm:px-6'>
        <p className='text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase'>
          {t('pendingReviews.eyebrow')}
        </p>
        <h2 className='mt-1 text-lg font-semibold tracking-tight'>
          {t('pendingReviews.title')}
        </h2>
        <p className='mt-1 text-sm text-muted-foreground'>
          {t('pendingReviews.description')}
        </p>
      </div>

      {loading ? (
        <div className='p-6'>
          <Skeleton className='h-32 w-full rounded-xl' />
        </div>
      ) : items.length === 0 ? (
        <div className='px-2 py-2'>
          <CmsListEmptyState plain className='min-h-56 py-10' />
        </div>
      ) : (
        <div className='overflow-x-auto'>
          <Table>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                <TableHead>{t('pendingReviews.chapterColumn')}</TableHead>
                <TableHead>{tc('status')}</TableHead>
                <TableHead className='text-end'>{tc('action')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((ch) => (
                <TableRow key={ch.id}>
                  <TableCell>
                    <Link
                      to='/chapters/$chapterId'
                      params={{ chapterId: ch.id }}
                      className='font-medium hover:underline'
                    >
                      #{ch.chapterNumber}
                      {ch.titleVn ? ` · ${ch.titleVn}` : ''}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <StatusPill status={ch.status} />
                  </TableCell>
                  <TableCell className='text-end'>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='h-8 w-8'
                      asChild
                    >
                      <Link
                        to='/chapters/$chapterId'
                        params={{ chapterId: ch.id }}
                        title={t('pendingReviews.review')}
                      >
                        <Eye className='h-4 w-4' />
                        <span className='sr-only'>
                          {t('pendingReviews.review')}
                        </span>
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </BezelCard>
  )
}
