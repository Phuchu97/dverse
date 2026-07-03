import { useQuery } from '@tanstack/react-query'
import { format, isValid } from 'date-fns'
import { BezelCard } from '@/components/cms/bezel-card'
import { chaptersApi } from '@/lib/api'

type Props = { chapterId: string }

function formatAuditDate(value: string | undefined) {
  if (!value) return '—'
  const date = new Date(value)
  if (!isValid(date)) return '—'
  return format(date, 'dd MMM yyyy, HH:mm')
}

export function ChapterAuditPanel({ chapterId }: Props) {
  const { data: logs = [], isLoading, isError } = useQuery({
    queryKey: ['chapter-audit', chapterId],
    queryFn: async () => (await chaptersApi.auditLogs(chapterId)).data,
    retry: false,
  })

  return (
    <BezelCard>
      <h3 className='mb-4 text-sm font-medium'>Change history</h3>
      {isLoading ? (
        <p className='text-sm text-muted-foreground'>Loading audit trail...</p>
      ) : isError ? (
        <p className='text-sm text-muted-foreground'>Audit history is unavailable.</p>
      ) : logs.length === 0 ? (
        <p className='text-sm text-muted-foreground'>
          No recorded changes yet. Edits and lifecycle actions will appear here.
        </p>
      ) : (
        <ul className='divide-y divide-border/60'>
          {logs.map((log) => (
            <li
              key={log.id}
              className='flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm'
            >
              <span className='font-medium capitalize'>
                {(log.action ?? 'update').replace(/_/g, ' ')}
              </span>
              <time className='font-mono text-xs text-muted-foreground tabular-nums'>
                {formatAuditDate(log.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </BezelCard>
  )
}
