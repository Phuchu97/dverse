import { useQuery } from '@tanstack/react-query'
import { format, isValid } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { BezelCard } from '@/components/cms/bezel-card'
import { chaptersApi } from '@/lib/api'
import { getChapterStatusLabel } from '../lib/chapter-workflow'

type Props = { chapterId: string }

function formatLogDate(value: string) {
  const date = new Date(value)
  if (!isValid(date)) return '—'
  return format(date, 'dd MMM yyyy, HH:mm')
}

export function ChapterApprovalTimeline({ chapterId }: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'timeline' })

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['chapter-approval-logs', chapterId],
    queryFn: async () => (await chaptersApi.approvalLogs(chapterId)).data,
  })

  return (
    <BezelCard>
      <h3 className='mb-4 text-sm font-medium'>{t('title')}</h3>
      {isLoading ? (
        <p className='text-sm text-muted-foreground'>{t('loading')}</p>
      ) : logs.length === 0 ? (
        <p className='text-sm text-muted-foreground'>{t('empty')}</p>
      ) : (
        <ul className='space-y-0 divide-y divide-border/60'>
          {logs.map((log) => (
            <li key={log.id} className='flex gap-3 py-3 text-sm'>
              <div className='mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary/70' />
              <div className='min-w-0 flex-1'>
                <p className='font-medium'>
                  {t(`actions.${log.action}`, {
                    defaultValue: getChapterStatusLabel(log.action),
                  })}
                </p>
                <time className='text-xs text-muted-foreground tabular-nums'>
                  {formatLogDate(log.createdAt)}
                </time>
                {log.reason && (
                  <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
                    {log.reason}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </BezelCard>
  )
}
