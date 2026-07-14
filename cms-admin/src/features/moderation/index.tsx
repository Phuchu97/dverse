import { useEffect, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  moderationApi,
  type ForbiddenWord,
  type ReportItem,
} from '@/lib/api/moderation'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { usePermission } from '@/hooks/usePermission'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  CmsDataTable,
  CmsDataTableFilterField,
  CmsDataTableFilterPanel,
} from '@/components/cms/cms-data-table'
import { CmsListEmptyState } from '@/components/cms/cms-list-empty-state'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ForbiddenWordsImportGuide } from './components/forbidden-words-import-guide'

function ModerationPageShell({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  const containerRef = useGsapEntrance<HTMLDivElement>()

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
        <CmsPageHeader title={title} description={description} />
        {children}
      </Main>
    </>
  )
}

function reportStatusVariant(status: string) {
  if (status === 'confirmed') return 'destructive' as const
  if (status === 'dismissed') return 'secondary' as const
  return 'outline' as const
}

function ReportReviewDialog({
  item,
  open,
  onOpenChange,
  onSuccess,
}: {
  item: ReportItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}) {
  const { t } = useTranslation('moderation')
  const { t: tc } = useTranslation('common')
  const canEdit = usePermission('moderation.edit')

  const form = useForm<{ status: string; adminNotes: string }>({
    defaultValues: { status: 'pending', adminNotes: '' },
  })

  useEffect(() => {
    if (!item || !open) return
    form.reset({
      status: item.status || 'pending',
      adminNotes: item.adminNotes ?? '',
    })
  }, [item, open, form])

  const mutation = useMutation({
    mutationFn: (values: { status: string; adminNotes: string }) =>
      moderationApi.patchReport(item!.id, values),
    onSuccess: () => {
      toast.success(t('reports.updated'))
      onSuccess()
      onOpenChange(false)
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  if (!item) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>{t('reports.review')}</DialogTitle>
        </DialogHeader>
        <div className='grid gap-3 text-sm'>
          <div>
            <span className='text-muted-foreground'>
              {t('reports.columns.reporter')}:{' '}
            </span>
            {item.reporterName || item.reporterEmail || '—'}
          </div>
          <div>
            <span className='text-muted-foreground'>
              {t('reports.columns.entity')}:{' '}
            </span>
            {t(`reports.entityTypes.${item.entityType as 'comment'}`, {
              defaultValue: item.entityType,
            })}
            {item.entityLabel ? ` — ${item.entityLabel}` : ''}
          </div>
          <div>
            <span className='text-muted-foreground'>
              {t('reports.columns.reason')}:{' '}
            </span>
            {t(`reports.reasons.${item.reason as 'spam'}`, {
              defaultValue: item.reason,
            })}
          </div>
          {item.details && (
            <div>
              <div className='text-muted-foreground'>
                {t('reports.fields.details')}
              </div>
              <p className='mt-1 rounded-md border p-3'>{item.details}</p>
            </div>
          )}
        </div>
        {canEdit && (
          <form
            className='grid gap-4'
            onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          >
            <div className='grid gap-2'>
              <Label>{t('reports.columns.status')}</Label>
              <Select
                value={form.watch('status')}
                onValueChange={(v) => form.setValue('status', v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='pending'>
                    {t('reports.status.pending')}
                  </SelectItem>
                  <SelectItem value='confirmed'>
                    {t('reports.status.confirmed')}
                  </SelectItem>
                  <SelectItem value='dismissed'>
                    {t('reports.status.dismissed')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className='grid gap-2'>
              <Label>{t('reports.fields.adminNotes')}</Label>
              <Textarea rows={3} {...form.register('adminNotes')} />
            </div>
            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={() => onOpenChange(false)}
              >
                {tc('cancel')}
              </Button>
              <Button type='submit' disabled={mutation.isPending}>
                {tc('save')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function ModerationReportsPage() {
  const { t } = useTranslation('moderation')
  const { t: tc } = useTranslation('common')
  const queryClient = useQueryClient()
  const canEdit = usePermission('moderation.edit')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [entityFilter, setEntityFilter] = useState('')
  const [page, setPage] = useState(1)
  const [reviewTarget, setReviewTarget] = useState<ReportItem | null>(null)
  const pageSize = 20

  const { data, isLoading } = useQuery({
    queryKey: [
      'moderation',
      'reports',
      search,
      statusFilter,
      entityFilter,
      page,
    ],
    queryFn: async () =>
      await moderationApi.listReports({
        search: search || undefined,
        status: statusFilter || undefined,
        entityType: entityFilter || undefined,
        page,
        perPage: pageSize,
      }),
  })

  const items = data?.items ?? []
  const total = data?.total ?? 0

  return (
    <ModerationPageShell
      title={t('pages.reports.title')}
      description={t('pages.reports.description')}
    >
      <CmsDataTable
        filterPanel={
          <CmsDataTableFilterPanel className='grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            <CmsDataTableFilterField label={tc('search')}>
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder={tc('searchPlaceholder')}
                className='h-10'
              />
            </CmsDataTableFilterField>
            <CmsDataTableFilterField label={t('reports.filters.status')}>
              <Select
                value={statusFilter || 'all'}
                onValueChange={(v) => {
                  setStatusFilter(v === 'all' ? '' : v)
                  setPage(1)
                }}
              >
                <SelectTrigger className='h-10 w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>{tc('allStatuses')}</SelectItem>
                  <SelectItem value='pending'>
                    {t('reports.status.pending')}
                  </SelectItem>
                  <SelectItem value='confirmed'>
                    {t('reports.status.confirmed')}
                  </SelectItem>
                  <SelectItem value='dismissed'>
                    {t('reports.status.dismissed')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </CmsDataTableFilterField>
            <CmsDataTableFilterField label={t('reports.filters.entityType')}>
              <Select
                value={entityFilter || 'all'}
                onValueChange={(v) => {
                  setEntityFilter(v === 'all' ? '' : v)
                  setPage(1)
                }}
              >
                <SelectTrigger className='h-10 w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>
                    {t('reports.entityTypes.all')}
                  </SelectItem>
                  <SelectItem value='comment'>
                    {t('reports.entityTypes.comment')}
                  </SelectItem>
                  <SelectItem value='series'>
                    {t('reports.entityTypes.series')}
                  </SelectItem>
                  <SelectItem value='chapter'>
                    {t('reports.entityTypes.chapter')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </CmsDataTableFilterField>
          </CmsDataTableFilterPanel>
        }
        isLoading={isLoading}
        isEmpty={!isLoading && items.length === 0}
        hasActiveFilters={Boolean(
          search.trim() || statusFilter || entityFilter
        )}
        searchQuery={search}
        onClearFilters={() => {
          setSearch('')
          setStatusFilter('')
          setEntityFilter('')
          setPage(1)
        }}
        empty={<CmsListEmptyState title={t('reports.empty')} />}
        pagination={{ page, pageSize, total, onPageChange: setPage }}
        staggerRows
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('reports.columns.reporter')}</TableHead>
              <TableHead>{t('reports.columns.entity')}</TableHead>
              <TableHead>{t('reports.columns.reason')}</TableHead>
              <TableHead>{t('reports.columns.status')}</TableHead>
              <TableHead>{t('reports.columns.createdAt')}</TableHead>
              <TableHead className='text-end'>{tc('actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <div className='font-medium'>{item.reporterName || '—'}</div>
                  <div className='text-xs text-muted-foreground'>
                    {item.reporterEmail}
                  </div>
                </TableCell>
                <TableCell>
                  <div className='text-sm'>
                    {t(`reports.entityTypes.${item.entityType as 'comment'}`, {
                      defaultValue: item.entityType,
                    })}
                  </div>
                  {item.entityLabel && (
                    <div className='line-clamp-2 text-xs text-muted-foreground'>
                      {item.entityLabel}
                    </div>
                  )}
                </TableCell>
                <TableCell className='text-sm'>
                  {t(`reports.reasons.${item.reason as 'spam'}`, {
                    defaultValue: item.reason,
                  })}
                </TableCell>
                <TableCell>
                  <Badge variant={reportStatusVariant(item.status)}>
                    {t(`reports.status.${item.status as 'pending'}`, {
                      defaultValue: item.status,
                    })}
                  </Badge>
                </TableCell>
                <TableCell className='text-xs text-muted-foreground'>
                  {new Date(item.createdAt).toLocaleString('vi-VN')}
                </TableCell>
                <TableCell className='text-end'>
                  {canEdit && (
                    <Button
                      variant='ghost'
                      size='icon'
                      className='h-8 w-8'
                      onClick={() => setReviewTarget(item)}
                    >
                      <Eye className='h-4 w-4' />
                      <span className='sr-only'>{t('reports.review')}</span>
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CmsDataTable>

      <ReportReviewDialog
        item={reviewTarget}
        open={!!reviewTarget}
        onOpenChange={(open) => !open && setReviewTarget(null)}
        onSuccess={() =>
          queryClient.invalidateQueries({ queryKey: ['moderation', 'reports'] })
        }
      />
    </ModerationPageShell>
  )
}

type WordFormValues = { word: string; isActive: boolean }

function ForbiddenWordFormDialog({
  open,
  onOpenChange,
  item,
  onSuccess,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: ForbiddenWord | null
  onSuccess: () => void
}) {
  const { t } = useTranslation('moderation')
  const { t: tc } = useTranslation('common')
  const form = useForm<WordFormValues>({
    defaultValues: { word: '', isActive: true },
  })

  useEffect(() => {
    if (!open) return
    form.reset({
      word: item?.word ?? '',
      isActive: item?.isActive ?? true,
    })
  }, [open, item, form])

  const mutation = useMutation({
    mutationFn: (values: WordFormValues) =>
      item
        ? moderationApi.updateForbiddenWord(item.id, values)
        : moderationApi.createForbiddenWord(values),
    onSuccess: () => {
      toast.success(
        item ? t('forbiddenWords.updated') : t('forbiddenWords.created')
      )
      onSuccess()
      onOpenChange(false)
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>
            {item ? t('forbiddenWords.edit') : t('forbiddenWords.add')}
          </DialogTitle>
        </DialogHeader>
        <form
          className='grid gap-4'
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        >
          <div className='grid gap-2'>
            <Label>{t('forbiddenWords.fields.word')}</Label>
            <Input {...form.register('word', { required: true })} />
          </div>
          <div className='flex items-center gap-2'>
            <Switch
              checked={form.watch('isActive')}
              onCheckedChange={(v) => form.setValue('isActive', v)}
            />
            <Label>{t('forbiddenWords.fields.active')}</Label>
          </div>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
            >
              {tc('cancel')}
            </Button>
            <Button type='submit' disabled={mutation.isPending}>
              {tc('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ForbiddenWordImportDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}) {
  const { t } = useTranslation('moderation')
  const { t: tc } = useTranslation('common')
  const [bulk, setBulk] = useState('')
  const [file, setFile] = useState<File | null>(null)

  const mutation = useMutation({
    mutationFn: async () => {
      if (file) {
        return moderationApi.importForbiddenWordsFile(file)
      }
      const words = bulk
        .split('\n')
        .map((w) => w.trim())
        .filter((w) => w && !w.startsWith('#'))
      if (!words.length) throw new Error('empty')
      return moderationApi.importForbiddenWords({ words })
    },
    onSuccess: (data) => {
      toast.success(t('forbiddenWords.imported', { count: data.inserted ?? 0 }))
      setBulk('')
      setFile(null)
      onSuccess()
      onOpenChange(false)
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            {t('forbiddenWords.import')}
            <ForbiddenWordsImportGuide />
          </DialogTitle>
        </DialogHeader>
        <div className='grid gap-4'>
          <div className='grid gap-2'>
            <Label>{t('forbiddenWords.fields.bulkWords')}</Label>
            <Textarea
              rows={6}
              value={bulk}
              onChange={(e) => setBulk(e.target.value)}
            />
          </div>
          <div className='grid gap-2'>
            <Label>File (.txt / .csv)</Label>
            <Input
              type='file'
              accept='.txt,.csv,text/plain,text/csv'
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            type='button'
            variant='outline'
            onClick={() => onOpenChange(false)}
          >
            {tc('cancel')}
          </Button>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || (!bulk.trim() && !file)}
          >
            {t('forbiddenWords.import')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ModerationForbiddenWordsPage() {
  const { t } = useTranslation('moderation')
  const { t: tc } = useTranslation('common')
  const queryClient = useQueryClient()
  const canCreate = usePermission('moderation.edit')
  const canDelete = usePermission('moderation.delete')
  const canImport = usePermission('moderation.import')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [editing, setEditing] = useState<ForbiddenWord | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ForbiddenWord | null>(null)
  const pageSize = 50

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: ['moderation', 'forbidden-words'],
    })

  const { data, isLoading } = useQuery({
    queryKey: ['moderation', 'forbidden-words', search, page],
    queryFn: async () =>
      await moderationApi.listForbiddenWords({
        search: search || undefined,
        page,
        perPage: pageSize,
      }),
  })

  const deleteMutation = useMutation({
    mutationFn: (item: ForbiddenWord) =>
      moderationApi.deleteForbiddenWord(item.id),
    onSuccess: () => {
      invalidate()
      setDeleteTarget(null)
      toast.success(t('forbiddenWords.deleted'))
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const items = data?.items ?? []
  const total = data?.total ?? 0

  return (
    <ModerationPageShell
      title={t('pages.forbiddenWords.title')}
      description={t('pages.forbiddenWords.description')}
    >
      <CmsDataTable
        search={{
          value: search,
          onChange: (value) => {
            setSearch(value)
            setPage(1)
          },
        }}
        actions={
          canCreate || canImport ? (
            <div className='flex gap-2'>
              {canImport && (
                <Button variant='outline' onClick={() => setImportOpen(true)}>
                  <Upload className='me-2 h-4 w-4' />
                  {t('forbiddenWords.import')}
                </Button>
              )}
              {canCreate && (
                <Button
                  onClick={() => {
                    setEditing(null)
                    setDialogOpen(true)
                  }}
                >
                  <Plus className='me-2 h-4 w-4' />
                  {t('forbiddenWords.add')}
                </Button>
              )}
            </div>
          ) : undefined
        }
        isLoading={isLoading}
        isEmpty={!isLoading && items.length === 0}
        hasActiveFilters={Boolean(search.trim())}
        searchQuery={search}
        onClearFilters={() => {
          setSearch('')
          setPage(1)
        }}
        empty={
          <CmsListEmptyState
            title={t('forbiddenWords.empty')}
            action={
              canCreate ? (
                <Button
                  onClick={() => {
                    setEditing(null)
                    setDialogOpen(true)
                  }}
                >
                  <Plus className='me-2 h-4 w-4' />
                  {t('forbiddenWords.add')}
                </Button>
              ) : undefined
            }
          />
        }
        pagination={{ page, pageSize, total, onPageChange: setPage }}
        staggerRows
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('forbiddenWords.columns.word')}</TableHead>
              <TableHead>{t('forbiddenWords.columns.active')}</TableHead>
              <TableHead className='text-end'>{tc('actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className='font-medium'>{item.word}</TableCell>
                <TableCell>
                  <Badge variant={item.isActive ? 'default' : 'secondary'}>
                    {item.isActive
                      ? t('forbiddenWords.columns.activeOn')
                      : t('forbiddenWords.columns.activeOff')}
                  </Badge>
                </TableCell>
                <TableCell className='text-end'>
                  <div className='flex justify-end gap-1'>
                    {canCreate && (
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-8 w-8'
                        title={tc('edit')}
                        onClick={() => {
                          setEditing(item)
                          setDialogOpen(true)
                        }}
                      >
                        <Pencil className='h-4 w-4' />
                        <span className='sr-only'>{tc('edit')}</span>
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-8 w-8'
                        title={tc('delete')}
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 className='h-4 w-4' />
                        <span className='sr-only'>{tc('delete')}</span>
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CmsDataTable>

      <ForbiddenWordFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={editing}
        onSuccess={invalidate}
      />

      <ForbiddenWordImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onSuccess={invalidate}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t('forbiddenWords.deleteTitle')}
        desc={t('forbiddenWords.deleteDesc', {
          word: deleteTarget?.word ?? '',
        })}
        confirmText={tc('delete')}
        destructive
        handleConfirm={() =>
          deleteTarget && deleteMutation.mutate(deleteTarget)
        }
        isLoading={deleteMutation.isPending}
      />
    </ModerationPageShell>
  )
}
