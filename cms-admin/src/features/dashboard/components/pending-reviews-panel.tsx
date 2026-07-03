import { Link } from '@tanstack/react-router'
import { BezelCard } from '@/components/cms/bezel-card'
import { CmsEmptyState } from '@/components/cms/cms-empty-state'
import { StatusPill } from '@/components/cms/status-pill'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { Chapter } from '@/lib/api'

type Props = {
  items: Chapter[]
  loading?: boolean
}

export function PendingReviewsPanel({ items, loading }: Props) {
  return (
    <BezelCard padding='sm' innerClassName='p-0'>
      <div className='border-b border-border/40 px-5 py-5 sm:px-6'>
        <p className='text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground'>
          Moderation queue
        </p>
        <h2 className='mt-1 text-lg font-semibold tracking-tight'>
          Pending chapter reviews
        </h2>
        <p className='mt-1 text-sm text-muted-foreground'>
          Chapters submitted by editors and waiting for approval.
        </p>
      </div>

      {loading ? (
        <div className='p-6'>
          <Skeleton className='h-32 w-full rounded-xl' />
        </div>
      ) : items.length === 0 ? (
        <div className='px-4 py-2'>
          <CmsEmptyState
            illustration='emptyChapters'
            title='Không có chapter chờ duyệt'
            description='Khi editor submit chapter mới, chúng sẽ xuất hiện ở đây để bạn review.'
            layout='vertical'
            plain
          />
        </div>
      ) : (
        <div className='overflow-x-auto'>
          <Table>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                <TableHead>Chapter</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className='text-end'>Action</TableHead>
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
                    <Link
                      to='/chapters/$chapterId'
                      params={{ chapterId: ch.id }}
                      className='text-sm text-primary hover:underline'
                    >
                      Review
                    </Link>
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
