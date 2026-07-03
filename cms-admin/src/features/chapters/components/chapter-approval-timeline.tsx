import { useQuery } from '@tanstack/react-query'
import { format, isValid } from 'date-fns'
import { BezelCard } from '@/components/cms/bezel-card'
import { chaptersApi } from '@/lib/api'
import { getChapterStatusLabel } from '../lib/chapter-workflow'

type Props = { chapterId: string }

function formatLogDate(value: string) {
  const date = new Date(value)
  if (!isValid(date)) return '—'
  return format(date, 'dd MMM yyyy, HH:mm')
}

const ACTION_LABELS: Record<string, string> = {
  submit: 'Submitted for review',
  approve: 'Approved',
  reject: 'Rejected',
  publish: 'Published',
  unpublish: 'Unpublished',
  schedule: 'Scheduled',
  unschedule: 'Unscheduled',
  auto_publish: 'Auto-published',
}

export function ChapterApprovalTimeline({ chapterId }: Props) {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['chapter-approval-logs', chapterId],
    queryFn: async () => (await chaptersApi.approvalLogs(chapterId)).data,
  })

  return (
    <BezelCard>
      <h3 className='mb-4 text-sm font-medium'>Approval history</h3>
      {isLoading ? (
        <p className='text-sm text-muted-foreground'>Loading history...</p>
      ) : logs.length === 0 ? (
        <p className='text-sm text-muted-foreground'>
          Workflow actions will be recorded here once the chapter moves through review.
        </p>
      ) : (
        <ul className='space-y-0 divide-y divide-border/60'>
          {logs.map((log) => (
            <li key={log.id} className='flex gap-3 py-3 text-sm'>
              <div className='mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary/70' />
              <div className='min-w-0 flex-1'>
                <p className='font-medium'>
                  {ACTION_LABELS[log.action] ?? getChapterStatusLabel(log.action)}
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
