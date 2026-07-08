import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Eye, Upload } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  CmsDataTable,
  CmsDataTableFilterField,
  CmsDataTableFilterPanel,
} from '@/components/cms/cms-data-table'
import { CmsEmptyState } from '@/components/cms/cms-empty-state'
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
import { CONTENT_FORMATS, getContentFormatLabel } from '@/lib/content-format'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { usePermission } from '@/hooks/usePermission'
import { ChapterRejectDialog } from './components/chapter-reject-dialog'
import { ChapterScheduleDialog } from './components/chapter-schedule-dialog'
import { ChapterUploadSheet } from './components/chapter-upload-sheet'
import { ChapterWorkflowActions } from './components/chapter-workflow-actions'
import type { ChapterWorkflowAction } from './lib/chapter-workflow'

const QUEUE_TAB_VALUES = [
  '',
  'pending_review',
  'approved',
  'scheduled',
  'published',
  'hidden',
  'draft',
] as const

export function GlobalChapters() {
  const { t } = useTranslation('chapters', { keyPrefix: 'global' })
  const { t: tChapters } = useTranslation('chapters')
  const { t: tc } = useTranslation('common')
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('pending_review')
  const [formatFilter, setFormatFilter] = useState('')
  const [cpFilter, setCpFilter] = useState('')
  const [page, setPage] = useState(1)
  const [uploadChapter, setUploadChapter] = useState<Chapter | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [rejectChapter, setRejectChapter] = useState<Chapter | null>(null)
  const [scheduleChapter, setScheduleChapter] = useState<Chapter | null>(null)
  const [actionChapterId, setActionChapterId] = useState<string | null>(null)
  const canUpload = usePermission('chapter.upload')

  const queueTabs = useMemo(
    () =>
      QUEUE_TAB_VALUES.map((value) => ({
        value,
        label:
          value === ''
            ? t('tabs.all')
            : t(`tabs.${value}`, { defaultValue: value.replace(/_/g, ' ') }),
      })),
    [t]
  )

  const { data: cps = [] } = useQuery({
    queryKey: ['content-providers'],
    queryFn: async () => (await contentProvidersApi.list({ perPage: 100 })).data.items,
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

  const workflowMutation = useMutation({
    mutationFn: async ({
      id,
      action,
      payload,
    }: {
      id: string
      action: ChapterWorkflowAction
      payload?: string
    }) => {
      switch (action) {
        case 'submit':
          return chaptersApi.submit(id)
        case 'approve':
          return chaptersApi.approve(id)
        case 'reject':
          return chaptersApi.reject(id, payload)
        case 'publish':
          return chaptersApi.publish(id)
        case 'unpublish':
          return chaptersApi.unpublish(id)
        case 'schedule':
          return chaptersApi.schedule(id, payload!)
        case 'unschedule':
          return chaptersApi.unschedule(id)
        default:
          return Promise.reject(new Error('unknown'))
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chapters-global'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-pending'] })
      toast.success(t('updated'))
      setActionChapterId(null)
      setRejectChapter(null)
      setScheduleChapter(null)
    },
    onError: (error: unknown) => {
      const message =
        error && typeof error === 'object' && 'response' in error
          ? (error as { response?: { data?: { message?: string } } }).response?.data
              ?.message
          : undefined
      toast.error(message ?? t('updateFailed'))
    },
  })

  const openUpload = async (ch: Chapter) => {
    const full = await chaptersApi.get(ch.id)
    setUploadChapter(full.data)
    setSheetOpen(true)
  }

  const handleRowAction = (action: ChapterWorkflowAction, chapter: Chapter) => {
    setActionChapterId(chapter.id)
    workflowMutation.mutate({ id: chapter.id, action })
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
      <Main
        ref={containerRef}
        className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'
      >
        <CmsPageHeader
          eyebrow={t('eyebrow')}
          title={t('title')}
          description={t('description')}
        />

        <div className='flex flex-wrap gap-2'>
          {queueTabs.map((tab) => (
            <Button
              key={tab.value || 'all'}
              size='sm'
              variant={statusFilter === tab.value ? 'default' : 'outline'}
              className='rounded-full'
              onClick={() => {
                setStatusFilter(tab.value)
                setPage(1)
              }}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        <CmsDataTable
          filterPanel={
            <CmsDataTableFilterPanel className='md:grid-cols-2 lg:grid-cols-4'>
              <CmsDataTableFilterField label={tc('search')} className='lg:col-span-2'>
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  placeholder={t('searchPlaceholder')}
                  className='h-10'
                />
              </CmsDataTableFilterField>
              <CmsDataTableFilterField label={t('format')}>
                <Select
                  value={formatFilter || 'all'}
                  onValueChange={(v) => {
                    setFormatFilter(v === 'all' ? '' : v)
                    setPage(1)
                  }}
                >
                  <SelectTrigger className='h-10 w-full'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>{t('allFormats')}</SelectItem>
                    {CONTENT_FORMATS.map((fmt) => (
                      <SelectItem key={fmt.value} value={fmt.value}>
                        {getContentFormatLabel(fmt.value)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CmsDataTableFilterField>
              <CmsDataTableFilterField label={t('provider')}>
                <Select
                  value={cpFilter || 'all'}
                  onValueChange={(v) => {
                    setCpFilter(v === 'all' ? '' : v)
                    setPage(1)
                  }}
                >
                  <SelectTrigger className='h-10 w-full'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>{t('allProviders')}</SelectItem>
                    {cps.map((cp) => (
                      <SelectItem key={cp.id} value={cp.id}>
                        {cp.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CmsDataTableFilterField>
            </CmsDataTableFilterPanel>
          }
          isLoading={isLoading}
          isEmpty={!isLoading && items.length === 0}
          empty={
            <CmsEmptyState
              illustration='emptyChapters'
              title={t('emptyTitle')}
              description={t('emptyDescription')}
            />
          }
          pagination={{
            page,
            pageSize: 25,
            total,
            label: tChapters('paginationLabel'),
            onPageChange: setPage,
          }}
          staggerRows
        >
          <Table>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                <TableHead className='w-14'>{t('columns.number')}</TableHead>
                <TableHead>{t('columns.title')}</TableHead>
                <TableHead>{t('columns.format')}</TableHead>
                <TableHead>{t('columns.status')}</TableHead>
                <TableHead className='text-end'>{tc('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((ch) => (
                <TableRow key={ch.id} className='group'>
                  <TableCell className='font-mono tabular-nums text-muted-foreground'>
                    {ch.chapterNumber}
                  </TableCell>
                  <TableCell>
                    <Link
                      to='/chapters/$chapterId'
                      params={{ chapterId: ch.id }}
                      className='font-medium hover:underline'
                    >
                      {ch.titleVn || `Chapter ${ch.chapterNumber}`}
                    </Link>
                  </TableCell>
                  <TableCell className='text-sm text-muted-foreground'>
                    {getContentFormatLabel(ch.format)}
                  </TableCell>
                  <TableCell>
                    <StatusPill status={ch.status} />
                  </TableCell>
                  <TableCell className='text-end'>
                    <div className='flex flex-wrap items-center justify-end gap-1'>
                      <Button variant='ghost' size='icon' className='h-8 w-8' asChild>
                        <Link
                          to='/chapters/$chapterId'
                          params={{ chapterId: ch.id }}
                          title={t('actions.view')}
                        >
                          <Eye className='h-4 w-4' />
                          <span className='sr-only'>{t('actions.view')}</span>
                        </Link>
                      </Button>
                      {ch.status === 'draft' && canUpload && (
                        <Button
                          variant='ghost'
                          size='icon'
                          className='h-8 w-8'
                          title={t('actions.upload')}
                          onClick={() => openUpload(ch)}
                        >
                          <Upload className='h-4 w-4' />
                          <span className='sr-only'>{t('actions.upload')}</span>
                        </Button>
                      )}
                      <ChapterWorkflowActions
                        chapter={ch}
                        compact
                        loading={workflowMutation.isPending && actionChapterId === ch.id}
                        onAction={handleRowAction}
                        onSchedule={setScheduleChapter}
                        onReject={setRejectChapter}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CmsDataTable>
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
        loading={workflowMutation.isPending}
        onConfirm={(reason) => {
          if (rejectChapter) {
            workflowMutation.mutate({
              id: rejectChapter.id,
              action: 'reject',
              payload: reason,
            })
          }
        }}
      />
      <ChapterScheduleDialog
        open={!!scheduleChapter}
        onOpenChange={() => setScheduleChapter(null)}
        loading={workflowMutation.isPending}
        onConfirm={(at) => {
          if (scheduleChapter) {
            workflowMutation.mutate({
              id: scheduleChapter.id,
              action: 'schedule',
              payload: at,
            })
          }
        }}
      />
    </>
  )
}
