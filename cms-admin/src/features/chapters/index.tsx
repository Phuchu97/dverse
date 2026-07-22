import { useEffect, useState } from 'react'
import { ArrowLeftIcon, PlusIcon, UploadIcon } from '@radix-ui/react-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { chaptersApi, seriesApi, type Chapter } from '@/lib/api'
import {
  getContentFormatLabel,
  isTextContentFormat,
} from '@/lib/content-format'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { isOneshotSeries } from '@/lib/series-type'
import { usePermission } from '@/hooks/usePermission'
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
import { BezelCard } from '@/components/cms/bezel-card'
import { CmsDataTable } from '@/components/cms/cms-data-table'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { SeriesBulkImportDialog } from '@/features/series/components/series-bulk-import-dialog'
import { ChapterSortableTable } from './components/chapter-sortable-table'
import { PublishAllButton } from './components/publish-all-button'

export function Chapters() {
  const { t } = useTranslation('chapters', { keyPrefix: 'pipeline' })
  const { t: tChapters } = useTranslation('chapters')
  const { t: tc } = useTranslation('common')
  const { seriesId } = useParams({
    from: '/_authenticated/series/$seriesId/chapters/',
  })
  const navigate = useNavigate()
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()
  const [deleteTarget, setDeleteTarget] = useState<Chapter | null>(null)
  const [bulkImportOpen, setBulkImportOpen] = useState(false)
  const [page, setPage] = useState(1)
  const pageSize = 25

  const { data: series } = useQuery({
    queryKey: ['series', seriesId],
    queryFn: async () => (await seriesApi.get(seriesId)).data,
  })

  const { data: summary } = useQuery({
    queryKey: ['series-summary', seriesId],
    queryFn: async () => (await seriesApi.summary(seriesId)).data,
    retry: false,
  })

  const { data: chapterData, isLoading } = useQuery({
    queryKey: ['chapters', seriesId, page, pageSize],
    queryFn: async () =>
      (await chaptersApi.listBySeries(seriesId, { page, perPage: pageSize }))
        .data,
  })

  const chapterList = chapterData?.items ?? []
  const chapterTotal = chapterData?.total ?? 0
  const oneshot = isOneshotSeries(series?.type)
  const showBulkImport = !oneshot && isTextContentFormat(series?.format)
  const canPublish = usePermission('chapter.publish')
  const canUpload = usePermission('chapter.upload')
  const canDelete = usePermission('chapter.delete')
  const canEdit = usePermission('chapter.edit')
  const soleChapter = oneshot ? chapterList[0] : undefined

  useEffect(() => {
    if (oneshot && soleChapter) {
      navigate({
        to: '/series/$seriesId/chapters/new',
        params: { seriesId },
        search: { chapterId: soleChapter.id },
        replace: true,
      })
    }
  }, [navigate, oneshot, seriesId, soleChapter])

  const deleteMutation = useMutation({
    mutationFn: (id: string) => chaptersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chapters', seriesId] })
      setDeleteTarget(null)
      toast.success(t('removed'))
    },
    onError: () => toast.error(t('removeFailed')),
  })

  if (oneshot && (isLoading || soleChapter)) {
    return <Skeleton className='m-8 h-96 w-full rounded-[1.75rem]' />
  }

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main
        ref={containerRef}
        className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'
      >
        <Button variant='ghost' size='sm' className='w-fit' asChild>
          <Link to='/series/$seriesId/edit' params={{ seriesId }}>
            <ArrowLeftIcon className='me-1 h-4 w-4' /> {t('backToSeries')}
          </Link>
        </Button>

        <CmsPageHeader
          title={series?.titleVn ?? tc('chapters')}
          thumbnailUrl={series?.thumbnailUrl}
          thumbnailAlt={series?.titleVn}
          description={
            summary
              ? t('summaryPublished', {
                  published: summary.publishedCount,
                  total: summary.chapterCount,
                  mb: (summary.storageKb / 1024).toFixed(1),
                })
              : series?.format
                ? `${getContentFormatLabel(series.format)} · ${t('uploadHint')}`
                : t('uploadHint')
          }
          actions={
            !oneshot && chapterTotal > 0 && (canUpload || canPublish) ? (
              <>
                {canUpload && showBulkImport && (
                  <Button
                    type='button'
                    variant='outline'
                    className='transition-[transform] duration-300 active:scale-[0.98]'
                    onClick={() => setBulkImportOpen(true)}
                  >
                    <UploadIcon className='me-2 h-4 w-4' />
                    {t('importEpub')}
                  </Button>
                )}
                
                {canUpload && (
                  <Button
                    className='group px-6 transition-[transform,opacity] duration-300 active:scale-[0.98]'
                    asChild
                  >
                    <Link
                      to='/series/$seriesId/chapters/new'
                      params={{ seriesId }}
                    >
                      <PlusIcon className='me-2 h-4 w-4' /> {t('newChapter')}
                    </Link>
                  </Button>
                )}
                {canPublish && (
                  <PublishAllButton
                    seriesId={seriesId}
                    totalCount={chapterTotal}
                    publishedCount={summary?.publishedCount}
                    onPublished={() => {
                      void queryClient.invalidateQueries({
                        queryKey: ['chapters', seriesId],
                      })
                      void queryClient.invalidateQueries({
                        queryKey: ['series-summary', seriesId],
                      })
                      void queryClient.invalidateQueries({
                        queryKey: ['dashboard-pending'],
                      })
                    }}
                  />
                )}
              </>
            ) : null
          }
        />

        {isLoading ? (
          <Skeleton className='h-[420px] w-full rounded-[1.75rem]' />
        ) : chapterTotal === 0 ? (
          <BezelCard innerClassName='flex min-h-52 flex-col items-start justify-center gap-3 px-6 py-8'>
            <p className='text-lg font-medium'>
              {oneshot ? t('emptyOneshotTitle') : t('emptySeriesTitle')}
            </p>
            <p className='max-w-md text-sm leading-relaxed text-muted-foreground'>
              {oneshot ? t('emptyOneshotDesc') : t('emptySeriesDesc')}
            </p>
            <div className='flex flex-wrap gap-2'>
              {canUpload && (
                <Button asChild>
                  <Link
                    to='/series/$seriesId/chapters/new'
                    params={{ seriesId }}
                    search={
                      oneshot && soleChapter
                        ? { chapterId: soleChapter.id }
                        : undefined
                    }
                  >
                    <PlusIcon className='me-2 h-4 w-4' />
                    {oneshot ? t('setupChapter') : t('createFirstChapter')}
                  </Link>
                </Button>
              )}
              {showBulkImport && canUpload && (
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setBulkImportOpen(true)}
                >
                  <UploadIcon className='me-2 h-4 w-4' />
                  {t('importEpub')}
                </Button>
              )}
            </div>
          </BezelCard>
        ) : (
          <CmsDataTable
            bare
            pagination={{
              page,
              pageSize,
              total: chapterTotal,
              label: tChapters('paginationLabel'),
              onPageChange: setPage,
            }}
          >
            <ChapterSortableTable
              seriesId={seriesId}
              chapters={chapterList}
              totalCount={chapterTotal}
              publishedCount={summary?.publishedCount}
              isOneshot={oneshot}
              canPublish={canPublish}
              canUpload={canUpload}
              canDelete={canDelete}
              canReorder={canEdit}
              onReordered={() =>
                queryClient.invalidateQueries({
                  queryKey: ['chapters', seriesId],
                })
              }
              onDelete={setDeleteTarget}
              onBulkPublished={() => {
                void queryClient.invalidateQueries({
                  queryKey: ['chapters', seriesId],
                })
                void queryClient.invalidateQueries({
                  queryKey: ['series-summary', seriesId],
                })
                void queryClient.invalidateQueries({
                  queryKey: ['dashboard-pending'],
                })
              }}
            />
          </CmsDataTable>
        )}
      </Main>

      {showBulkImport && (
        <SeriesBulkImportDialog
          seriesId={seriesId}
          open={bulkImportOpen}
          onOpenChange={setBulkImportOpen}
          onComplete={() => {
            void queryClient.invalidateQueries({
              queryKey: ['chapters', seriesId],
            })
            void queryClient.invalidateQueries({
              queryKey: ['series-summary', seriesId],
            })
          }}
        />
      )}

      <AlertDialog
        open={!!deleteTarget && canDelete}
        onOpenChange={() => setDeleteTarget(null)}
      >
        <AlertDialogContent className='rounded-2xl'>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {tChapters('pipeline.removeDialog.title')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {tChapters('pipeline.removeDialog.description', {
                number: deleteTarget?.chapterNumber,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tc('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className='text-destructive-foreground bg-destructive hover:bg-destructive/90'
              onClick={() =>
                deleteTarget && deleteMutation.mutate(deleteTarget.id)
              }
            >
              {tc('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
