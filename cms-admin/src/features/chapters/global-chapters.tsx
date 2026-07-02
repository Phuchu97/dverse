import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { BezelCard } from '@/components/cms/bezel-card'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { StatusPill } from '@/components/cms/status-pill'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { chaptersApi, contentProvidersApi, type Chapter } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { ChapterRejectDialog } from './components/chapter-reject-dialog'
import { ChapterScheduleDialog } from './components/chapter-schedule-dialog'
import { ChapterUploadSheet } from './components/chapter-upload-sheet'

export function GlobalChapters() {
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [formatFilter, setFormatFilter] = useState('')
  const [cpFilter, setCpFilter] = useState('')
  const [page, setPage] = useState(1)
  const [uploadChapter, setUploadChapter] = useState<Chapter | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [rejectChapter, setRejectChapter] = useState<Chapter | null>(null)
  const [scheduleChapter, setScheduleChapter] = useState<Chapter | null>(null)

  const { data: cps = [] } = useQuery({
    queryKey: ['content-providers'],
    queryFn: async () => (await contentProvidersApi.list()).data,
  })

  const { data, isLoading } = useQuery({
    queryKey: ['chapters-global', search, statusFilter, formatFilter, cpFilter, page],
    queryFn: async () =>
      (
        await chaptersApi.list({
          search: search || undefined,
          statuses: statusFilter ? [statusFilter] : undefined,
          format: formatFilter || undefined,
          cpId: cpFilter || undefined,
          page,
          perPage: 25,
        })
      ).data,
  })

  const actionMutation = useMutation({
    mutationFn: ({ id, action, payload }: { id: string; action: string; payload?: string }) => {
      switch (action) {
        case 'submit': return chaptersApi.submit(id)
        case 'approve': return chaptersApi.approve(id)
        case 'reject': return chaptersApi.reject(id, payload)
        case 'publish': return chaptersApi.publish(id)
        case 'unpublish': return chaptersApi.unpublish(id)
        case 'schedule': return chaptersApi.schedule(id, payload!)
        default: return Promise.reject(new Error('unknown'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chapters-global'] })
      toast.success('Updated')
    },
  })

  const openUpload = async (ch: Chapter) => {
    const full = await chaptersApi.get(ch.id)
    setUploadChapter(full.data)
    setSheetOpen(true)
  }

  const items = data?.items ?? []
  const total = data?.total ?? 0

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main ref={containerRef} className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'>
        <CmsPageHeader
          eyebrow='Operations'
          title='All chapters'
          description='Cross-series review queue with format and provider filters.'
        />

        <BezelCard padding='sm' innerClassName='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <div className='grid gap-1.5'>
            <Label className='text-[11px] uppercase tracking-wider text-muted-foreground'>Search</Label>
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder='Title or number' />
          </div>
          <div className='grid gap-1.5'>
            <Label className='text-[11px] uppercase tracking-wider text-muted-foreground'>Status</Label>
            <Select value={statusFilter || 'all'} onValueChange={(v) => setStatusFilter(v === 'all' ? '' : v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>All</SelectItem>
                <SelectItem value='draft'>Draft</SelectItem>
                <SelectItem value='pending_review'>Pending</SelectItem>
                <SelectItem value='approved'>Approved</SelectItem>
                <SelectItem value='scheduled'>Scheduled</SelectItem>
                <SelectItem value='published'>Published</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className='grid gap-1.5'>
            <Label className='text-[11px] uppercase tracking-wider text-muted-foreground'>Format</Label>
            <Select value={formatFilter || 'all'} onValueChange={(v) => setFormatFilter(v === 'all' ? '' : v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>All</SelectItem>
                <SelectItem value='webtoon'>Webtoon</SelectItem>
                <SelectItem value='manga'>Manga</SelectItem>
                <SelectItem value='light_novel'>Light novel</SelectItem>
                <SelectItem value='ebook'>Ebook</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className='grid gap-1.5'>
            <Label className='text-[11px] uppercase tracking-wider text-muted-foreground'>Provider</Label>
            <Select value={cpFilter || 'all'} onValueChange={(v) => setCpFilter(v === 'all' ? '' : v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>All</SelectItem>
                {cps.map((cp) => (
                  <SelectItem key={cp.id} value={cp.id}>{cp.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </BezelCard>

        {isLoading ? (
          <Skeleton className='h-[400px] w-full rounded-[1.75rem]' />
        ) : (
          <BezelCard padding='sm' innerClassName='overflow-hidden p-0'>
            <Table data-stagger-rows>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Format</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className='text-end'>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((ch) => (
                  <TableRow key={ch.id}>
                    <TableCell className='font-mono tabular-nums'>{ch.chapterNumber}</TableCell>
                    <TableCell>
                      <Link to='/chapters/$chapterId' params={{ chapterId: ch.id }} className='hover:underline'>
                        {ch.titleVn || `Chapter ${ch.chapterNumber}`}
                      </Link>
                    </TableCell>
                    <TableCell className='text-muted-foreground'>{ch.format}</TableCell>
                    <TableCell><StatusPill status={ch.status} /></TableCell>
                    <TableCell className='text-end space-x-1'>
                      <Button variant='outline' size='sm' className='rounded-full' onClick={() => openUpload(ch)}>
                        Upload
                      </Button>
                      {ch.status === 'pending_review' && (
                        <>
                          <Button size='sm' className='rounded-full' onClick={() => actionMutation.mutate({ id: ch.id, action: 'approve' })}>
                            Approve
                          </Button>
                          <Button size='sm' variant='outline' className='rounded-full' onClick={() => setRejectChapter(ch)}>
                            Reject
                          </Button>
                        </>
                      )}
                      {ch.status === 'approved' && (
                        <Button size='sm' className='rounded-full' onClick={() => setScheduleChapter(ch)}>
                          Schedule
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </BezelCard>
        )}

        <div className='flex items-center justify-between text-sm text-muted-foreground'>
          <span className='tabular-nums'>{total} chapters</span>
          <div className='flex gap-2'>
            <Button variant='outline' size='sm' className='rounded-full' disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <Button variant='outline' size='sm' className='rounded-full' disabled={items.length < 25} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </div>
        </div>
      </Main>

      <ChapterUploadSheet
        chapter={uploadChapter}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onUpdated={() => queryClient.invalidateQueries({ queryKey: ['chapters-global'] })}
      />
      <ChapterRejectDialog
        open={!!rejectChapter}
        onOpenChange={() => setRejectChapter(null)}
        loading={actionMutation.isPending}
        onConfirm={(reason) => {
          if (rejectChapter) actionMutation.mutate({ id: rejectChapter.id, action: 'reject', payload: reason })
          setRejectChapter(null)
        }}
      />
      <ChapterScheduleDialog
        open={!!scheduleChapter}
        onOpenChange={() => setScheduleChapter(null)}
        loading={actionMutation.isPending}
        onConfirm={(at) => {
          if (scheduleChapter) actionMutation.mutate({ id: scheduleChapter.id, action: 'schedule', payload: at })
          setScheduleChapter(null)
        }}
      />
    </>
  )
}
