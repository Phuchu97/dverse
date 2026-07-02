import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon } from '@radix-ui/react-icons'
import { ConfigDrawer } from '@/components/config-drawer'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { StatusPill } from '@/components/cms/status-pill'
import { BezelCard } from '@/components/cms/bezel-card'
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
import { chaptersApi, seriesApi } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { ChapterApprovalTimeline } from './components/chapter-approval-timeline'
import { ChapterPreviewPanel } from './components/chapter-preview-panel'
import { ChapterRejectDialog } from './components/chapter-reject-dialog'
import { ChapterScheduleDialog } from './components/chapter-schedule-dialog'
import { ChapterTextEditor } from './components/chapter-text-editor'
import { ChapterUnlockForm } from './components/chapter-unlock-form'
import { ChapterUploadSheet } from './components/chapter-upload-sheet'
import { useState } from 'react'
import { toast } from 'sonner'

type Props = { chapterId: string }

export function ChapterDetail({ chapterId }: Props) {
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()
  const [uploadOpen, setUploadOpen] = useState(false)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)

  const { data: chapter, isLoading, refetch } = useQuery({
    queryKey: ['chapter', chapterId],
    queryFn: async () => (await chaptersApi.get(chapterId)).data,
  })

  const { data: series } = useQuery({
    queryKey: ['series', chapter?.seriesId],
    queryFn: async () => (await seriesApi.get(chapter!.seriesId)).data,
    enabled: !!chapter?.seriesId,
  })

  const { data: storage } = useQuery({
    queryKey: ['series-storage', chapter?.seriesId],
    queryFn: async () => (await seriesApi.storageStats(chapter!.seriesId)).data,
    enabled: !!chapter?.seriesId,
  })

  const metaMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => chaptersApi.patch(chapterId, data),
    onSuccess: () => {
      refetch()
      toast.success('Metadata saved')
    },
  })

  const actionMutation = useMutation({
    mutationFn: ({ action, payload }: { action: string; payload?: string }) => {
      switch (action) {
        case 'submit': return chaptersApi.submit(chapterId)
        case 'approve': return chaptersApi.approve(chapterId)
        case 'reject': return chaptersApi.reject(chapterId, payload)
        case 'publish': return chaptersApi.publish(chapterId)
        case 'unpublish': return chaptersApi.unpublish(chapterId)
        case 'schedule': return chaptersApi.schedule(chapterId, payload!)
        case 'unschedule': return chaptersApi.unschedule(chapterId)
        default: return Promise.reject(new Error('unknown'))
      }
    },
    onSuccess: () => {
      refetch()
      queryClient.invalidateQueries({ queryKey: ['chapters'] })
      toast.success('Updated')
    },
  })

  if (isLoading || !chapter) {
    return <Skeleton className='m-8 h-96 w-full rounded-[1.75rem]' />
  }

  const isImageFormat = ['webtoon', 'manga'].includes(chapter.format)
  const isTextFormat = ['light_novel', 'text'].includes(chapter.format)
  const isEbook = ['ebook', 'pdf', 'epub'].includes(chapter.format)

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main ref={containerRef} className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'>
        <Button variant='ghost' size='sm' className='w-fit rounded-full' asChild>
          <Link to='/series/$seriesId/chapters' params={{ seriesId: chapter.seriesId }}>
            <ArrowLeftIcon className='me-1 h-4 w-4' /> Back to chapters
          </Link>
        </Button>

        <CmsPageHeader
          eyebrow={series?.titleVn}
          title={chapter.titleVn || `Chapter ${chapter.chapterNumber}`}
          description={`Format: ${chapter.format} · ${chapter.pages?.length ?? 0} pages`}
          actions={
            <div className='flex flex-wrap gap-2'>
              <StatusPill status={chapter.status} />
              {chapter.status === 'approved' && (
                <Button className='rounded-full' size='sm' onClick={() => setScheduleOpen(true)}>
                  Schedule
                </Button>
              )}
              {chapter.status === 'scheduled' && (
                <Button className='rounded-full' size='sm' variant='outline' onClick={() => actionMutation.mutate({ action: 'unschedule' })}>
                  Unschedule
                </Button>
              )}
              {isImageFormat && (
                <Button className='rounded-full' size='sm' variant='outline' onClick={() => setUploadOpen(true)}>
                  Upload pages
                </Button>
              )}
            </div>
          }
        />

        <div className='grid gap-6 lg:grid-cols-[1.4fr_1fr]'>
          <div className='space-y-6'>
            <BezelCard>
              <h3 className='mb-4 text-sm font-medium'>Metadata</h3>
              <div className='grid gap-3 sm:grid-cols-2'>
                <div className='grid gap-2'>
                  <Label>Title (VN)</Label>
                  <Input
                    defaultValue={chapter.titleVn}
                    onBlur={(e) => metaMutation.mutate({ titleVn: e.target.value })}
                  />
                </div>
                <div className='grid gap-2'>
                  <Label>Chapter #</Label>
                  <Input
                    type='number'
                    defaultValue={chapter.chapterNumber}
                    onBlur={(e) => metaMutation.mutate({ chapterNumber: parseInt(e.target.value, 10) })}
                  />
                </div>
                <div className='grid gap-2'>
                  <Label>Format</Label>
                  <Select
                    defaultValue={chapter.format}
                    onValueChange={(v) => metaMutation.mutate({ format: v })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value='webtoon'>Webtoon</SelectItem>
                      <SelectItem value='manga'>Manga</SelectItem>
                      <SelectItem value='light_novel'>Light novel</SelectItem>
                      <SelectItem value='ebook'>Ebook</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {chapter.format === 'manga' && (
                  <div className='grid gap-2'>
                    <Label>Reading direction</Label>
                    <Select
                      defaultValue={chapter.readingDirection || 'horizontal'}
                      onValueChange={(v) => metaMutation.mutate({ readingDirection: v })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value='vertical'>Vertical</SelectItem>
                        <SelectItem value='horizontal'>Horizontal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </BezelCard>

            {isTextFormat && <ChapterTextEditor chapterId={chapterId} />}
            {isImageFormat && (
              <ChapterPreviewPanel
                chapterId={chapterId}
                horizontal={chapter.readingDirection === 'horizontal'}
              />
            )}
            <ChapterApprovalTimeline chapterId={chapterId} />
          </div>

          <div className='space-y-6'>
            <ChapterUnlockForm chapter={chapter} onSaved={() => refetch()} />
            {storage && (
              <BezelCard>
                <h3 className='mb-2 text-sm font-medium'>Series storage</h3>
                <p className='font-mono text-sm tabular-nums text-muted-foreground'>
                  {storage.pageCount} pages · {(storage.storageKb / 1024).toFixed(1)} MB
                </p>
              </BezelCard>
            )}
            {isEbook && (
              <BezelCard>
                <h3 className='mb-2 text-sm font-medium'>Ebook file</h3>
                <Input
                  type='file'
                  accept='.pdf,.epub,application/pdf'
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const ext = file.name.split('.').pop() ?? 'pdf'
                    await chaptersApi.uploadFile(chapterId, file, ext)
                    toast.success('File uploaded')
                    refetch()
                  }}
                />
              </BezelCard>
            )}
          </div>
        </div>
      </Main>

      <ChapterUploadSheet
        chapter={chapter}
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUpdated={() => refetch()}
      />
      <ChapterScheduleDialog
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        loading={actionMutation.isPending}
        onConfirm={(at) => {
          actionMutation.mutate({ action: 'schedule', payload: at })
          setScheduleOpen(false)
        }}
      />
      <ChapterRejectDialog
        open={rejectOpen}
        onOpenChange={ setRejectOpen}
        loading={actionMutation.isPending}
        onConfirm={(reason) => {
          actionMutation.mutate({ action: 'reject', payload: reason })
          setRejectOpen(false)
        }}
      />
    </>
  )
}
