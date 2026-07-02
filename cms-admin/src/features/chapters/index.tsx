import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { PlusIcon } from '@radix-ui/react-icons'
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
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
import { chaptersApi, seriesApi, type Chapter } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { ChapterReorderList } from './components/chapter-reorder-list'
import { ChapterUploadSheet } from './components/chapter-upload-sheet'

export function Chapters() {
  const { seriesId } = useParams({ from: '/_authenticated/series/$seriesId/chapters/' })
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()
  const [uploadChapter, setUploadChapter] = useState<Chapter | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Chapter | null>(null)

  const { data: series } = useQuery({
    queryKey: ['series', seriesId],
    queryFn: async () => (await seriesApi.get(seriesId)).data,
  })

  const { data: summary } = useQuery({
    queryKey: ['series-summary', seriesId],
    queryFn: async () => (await seriesApi.summary(seriesId)).data,
  })

  const { data: chapters = [], isLoading } = useQuery({
    queryKey: ['chapters', seriesId],
    queryFn: async () => (await chaptersApi.listBySeries(seriesId)).data,
  })

  const createMutation = useMutation({
    mutationFn: () =>
      chaptersApi.create(seriesId, {
        chapterNumber: chapters.length + 1,
        titleVn: `Chapter ${chapters.length + 1}`,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chapters', seriesId] })
      toast.success('Chapter created')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => chaptersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chapters', seriesId] })
      setDeleteTarget(null)
      toast.success('Chapter removed')
    },
  })

  const openUpload = async (ch: Chapter) => {
    const full = await chaptersApi.get(ch.id)
    setUploadChapter(full.data)
    setSheetOpen(true)
  }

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
          <Link to='/series'>Back to series</Link>
        </Button>

        <CmsPageHeader
          eyebrow='Chapter pipeline'
          title={series?.titleVn ?? 'Chapters'}
          description={
            summary
              ? `${summary.publishedCount} published · ${summary.chapterCount} total · ${(summary.storageKb / 1024).toFixed(1)} MB`
              : 'Upload, review, and publish chapters.'
          }
          actions={
            <Button
              className='rounded-full px-6'
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending}
            >
              <PlusIcon className='me-2 h-4 w-4' /> New chapter
            </Button>
          }
        />

        <ChapterReorderList
          seriesId={seriesId}
          chapters={chapters}
          onReordered={() => queryClient.invalidateQueries({ queryKey: ['chapters', seriesId] })}
        />

        {isLoading ? (
          <Skeleton className='h-[400px] w-full rounded-[1.75rem]' />
        ) : (
          <BezelCard padding='sm' innerClassName='overflow-hidden p-0'>
            <Table data-stagger-rows>
              <TableHeader>
                <TableRow className='hover:bg-transparent'>
                  <TableHead>#</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className='text-end'>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {chapters.map((ch) => (
                  <TableRow key={ch.id}>
                    <TableCell className='font-mono tabular-nums'>{ch.chapterNumber}</TableCell>
                    <TableCell>
                      <Link
                        to='/chapters/$chapterId'
                        params={{ chapterId: ch.id }}
                        className='font-medium hover:underline'
                      >
                        {ch.titleVn || `Chapter ${ch.chapterNumber}`}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <StatusPill status={ch.status} />
                    </TableCell>
                    <TableCell className='text-end'>
                      <div className='flex flex-wrap justify-end gap-1'>
                        <Button variant='outline' size='sm' className='rounded-full' asChild>
                          <Link to='/chapters/$chapterId' params={{ chapterId: ch.id }}>
                            Open
                          </Link>
                        </Button>
                        <Button
                          variant='ghost'
                          size='sm'
                          className='rounded-full'
                          onClick={() => openUpload(ch)}
                        >
                          Upload
                        </Button>
                        <Button
                          variant='ghost'
                          size='sm'
                          className='text-destructive'
                          onClick={() => setDeleteTarget(ch)}
                        >
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </BezelCard>
        )}
      </Main>

      <ChapterUploadSheet
        chapter={uploadChapter}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onUpdated={() => queryClient.invalidateQueries({ queryKey: ['chapters', seriesId] })}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent className='rounded-2xl'>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove chapter</AlertDialogTitle>
            <AlertDialogDescription>
              Soft-delete chapter #{deleteTarget?.chapterNumber}? This cannot be undone from the reader app.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className='rounded-full'>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className='rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90'
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
