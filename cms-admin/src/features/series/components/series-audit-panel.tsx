import { useEffect, useMemo, useState } from 'react'
import { format, isValid } from 'date-fns'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { seriesApi } from '@/lib/api'
import { BezelCard } from '@/components/cms/bezel-card'
import { CmsTablePagination } from '@/components/cms/cms-table-pagination'

type Props = { seriesId: string }

const PAGE_SIZE = 8

function formatAuditDate(value: string | undefined) {
  if (!value) return '—'
  const date = new Date(value)
  if (!isValid(date)) return '—'
  return format(date, 'dd MMM yyyy, HH:mm')
}

export function SeriesAuditPanel({ seriesId }: Props) {
  const { t } = useTranslation('series', { keyPrefix: 'audit' })
  const [page, setPage] = useState(1)

  const {
    data: logs = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['series-audit', seriesId],
    queryFn: async () => (await seriesApi.auditLogs(seriesId)).data,
    retry: false,
  })

  useEffect(() => {
    setPage(1)
  }, [seriesId, logs.length])

  const pageCount = Math.max(1, Math.ceil(logs.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return logs.slice(start, start + PAGE_SIZE)
  }, [logs, safePage])

  const actionLabel = (action: string | undefined) => {
    const key = (action ?? 'update').toLowerCase()
    return t(`actions.${key}`, {
      defaultValue: t('actions.unknown', {
        action: (action ?? 'update').replace(/_/g, ' '),
      }),
    })
  }

  return (
    <BezelCard>
      {isLoading ? (
        <p className='text-sm text-muted-foreground'>{t('loading')}</p>
      ) : isError ? (
        <p className='text-sm text-muted-foreground'>{t('unavailable')}</p>
      ) : logs.length === 0 ? (
        <p className='text-sm text-muted-foreground'>{t('empty')}</p>
      ) : (
        <div className='grid gap-4'>
          <ul className='divide-y divide-border/60'>
            {pageItems.map((log) => (
              <li
                key={log.id}
                className='flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm first:pt-0 last:pb-0'
              >
                <span className='font-medium'>{actionLabel(log.action)}</span>
                <time className='font-mono text-xs text-muted-foreground tabular-nums'>
                  {formatAuditDate(log.createdAt)}
                </time>
              </li>
            ))}
          </ul>
          {logs.length > PAGE_SIZE ? (
            <CmsTablePagination
              page={safePage}
              pageSize={PAGE_SIZE}
              total={logs.length}
              label={t('paginationLabel')}
              onPageChange={setPage}
            />
          ) : null}
        </div>
      )}
    </BezelCard>
  )
}
