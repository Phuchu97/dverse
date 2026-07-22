import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { AnalyticsTopSeriesItem } from '@/lib/api/dashboard'
import { resolveMediaUrl } from '@/lib/media-url'
import { BezelCard } from '@/components/cms/bezel-card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCount } from '../lib/chart-data'

type Props = {
  items: AnalyticsTopSeriesItem[]
  loading?: boolean
  maxReads?: number
}

export function DashboardTopSeriesTable({ items, loading, maxReads }: Props) {
  const { t } = useTranslation('dashboard')
  const peak = maxReads ?? Math.max(...items.map((i) => i.readCount), 1)

  return (
    <BezelCard padding='sm' innerClassName='p-0'>
      <div className='border-b border-border/40 px-4 py-4 sm:px-5'>
        <h2 className='text-sm font-semibold tracking-tight'>
          {t('topSeries.title')}
        </h2>
      </div>

      {loading ? (
        <div className='p-5'>
          <Skeleton className='h-40 w-full rounded-xl' />
        </div>
      ) : items.length === 0 ? (
        <div className='flex min-h-40 items-center justify-center px-4 py-8 text-sm text-muted-foreground'>
          {t('charts.noData')}
        </div>
      ) : (
        <div className='overflow-x-auto'>
          <Table>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                <TableHead className='w-10 ps-5'>#</TableHead>
                <TableHead>{t('topSeries.name')}</TableHead>
                <TableHead>{t('topSeries.genre')}</TableHead>
                <TableHead className='text-end'>{t('topSeries.reads')}</TableHead>
                <TableHead className='pe-5 text-end'>
                  {t('topSeries.completion')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => (
                <TableRow key={item.seriesId}>
                  <TableCell className='ps-5 font-mono text-xs text-muted-foreground tabular-nums'>
                    {index + 1}
                  </TableCell>
                  <TableCell>
                    <div className='flex min-w-[12rem] items-center gap-3'>
                      <div className='h-10 w-7 shrink-0 overflow-hidden rounded-md bg-muted ring-1 ring-border/50'>
                        {item.thumbnailUrl ? (
                          <img
                            src={resolveMediaUrl(item.thumbnailUrl)}
                            alt=''
                            className='h-full w-full object-cover'
                          />
                        ) : null}
                      </div>
                      <div className='min-w-0'>
                        <Link
                          to='/series/$seriesId/edit'
                          params={{ seriesId: item.seriesId }}
                          className='block truncate font-medium hover:underline'
                        >
                          {item.title}
                        </Link>
                        {item.author ? (
                          <p className='truncate text-xs text-muted-foreground'>
                            {item.author}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {item.genreName ? (
                      <span className='inline-flex rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground'>
                        {item.genreName}
                      </span>
                    ) : (
                      <span className='text-muted-foreground'>—</span>
                    )}
                  </TableCell>
                  <TableCell className='text-end'>
                    <div className='flex flex-col items-end gap-1'>
                      <span className='font-mono text-sm font-medium tabular-nums'>
                        {formatCount(item.readCount)}
                      </span>
                      <div className='h-1 w-24 overflow-hidden rounded-full bg-muted'>
                        <div
                          className='h-full rounded-full bg-[var(--chart-1)]'
                          style={{
                            width: `${Math.max(8, (item.readCount / peak) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className='pe-5 text-end font-mono text-sm tabular-nums'>
                    {Math.round(item.completionRate)}%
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
