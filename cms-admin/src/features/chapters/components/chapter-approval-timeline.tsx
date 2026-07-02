import { useQuery } from '@tanstack/react-query'
import { chaptersApi } from '@/lib/api'

type Props = { chapterId: string }

export function ChapterApprovalTimeline({ chapterId }: Props) {
  const { data: logs = [] } = useQuery({
    queryKey: ['chapter-approval-logs', chapterId],
    queryFn: async () => (await chaptersApi.approvalLogs(chapterId)).data,
  })

  if (!logs.length) return null

  return (
    <div className='space-y-2 text-sm'>
      <h4 className='font-medium'>Approval History</h4>
      <ul className='space-y-1 border-l-2 pl-3'>
        {logs.map((log) => (
          <li key={log.id} className='text-muted-foreground'>
            <span className='font-medium text-foreground'>{log.action}</span>
            {' — '}
            {new Date(log.createdAt).toLocaleString()}
            {log.reason && <span className='block text-xs'>{log.reason}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
