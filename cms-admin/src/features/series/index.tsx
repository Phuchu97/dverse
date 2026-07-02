import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, getRouteApi } from '@tanstack/react-router'
import {
  ArrowRightIcon,
  CopyIcon,
  DownloadIcon,
  PlusIcon,
  TrashIcon,
} from '@radix-ui/react-icons'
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
import { contentProvidersApi, seriesApi } from '@/lib/api'
import { taxonomyApi } from '@/lib/api/taxonomy'
import { resolveMediaUrl } from '@/lib/media-url'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import { SeriesCreateDialog } from './components/series-create-dialog'
import { SeriesFiltersPanel, type SeriesFilters } from './components/series-filters'

const route = getRouteApi('/_authenticated/series/')

export function SeriesList() {
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const routeNavigate = route.useNavigate()
  const queryClient = useQueryClient()
  const search = route.useSearch()
  const [createOpen, setCreateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null)

  const {
    pagination,
    onPaginationChange,
    globalFilter,
    onGlobalFilterChange,
    columnFilters,
    onColumnFiltersChange,
  } = useTableUrlState({
    search,
    navigate: routeNavigate,
    pagination: { defaultPage: 1, defaultPageSize: 20 },
    globalFilter: { enabled: true, key: 'search' },
    columnFilters: [
      { columnId: 'status', searchKey: 'status', type: 'string' },
      { columnId: 'cpId', searchKey: 'cpId', type: 'string' },
      { columnId: 'format', searchKey: 'format', type: 'string' },
      { columnId: 'genreId', searchKey: 'genreId', type: 'string' },
      {
        columnId: 'isArchived',
        searchKey: 'isArchived',
        type: 'string',
        deserialize: (v) => (v === 'true' ? 'yes' : v === 'false' ? 'no' : ''),
        serialize: (v) => (v === 'yes' ? 'true' : v === 'no' ? 'false' : undefined),
      },
    ],
  })

  const filters: SeriesFilters = {
    search: globalFilter ?? '',
    status: (columnFilters.find((f) => f.id === 'status')?.value as string) ?? '',
    cpId: (columnFilters.find((f) => f.id === 'cpId')?.value as string) ?? '',
    format: (columnFilters.find((f) => f.id === 'format')?.value as string) ?? '',
    genreId: (columnFilters.find((f) => f.id === 'genreId')?.value as string) ?? '',
    sort: (search.sort as string) || 'created_desc',
    isArchived: (() => {
      const v = columnFilters.find((f) => f.id === 'isArchived')?.value as string
      if (v === 'yes') return true
      if (v === 'no') return false
      return undefined
    })(),
  }

  const setFilters = (f: SeriesFilters) => {
    onGlobalFilterChange?.(f.search)
    onColumnFiltersChange([
      { id: 'status', value: f.status },
      { id: 'cpId', value: f.cpId },
      { id: 'format', value: f.format },
      { id: 'genreId', value: f.genreId },
      {
        id: 'isArchived',
        value:
          f.isArchived === undefined ? '' : f.isArchived ? 'yes' : 'no',
      },
    ])
    routeNavigate({
      search: (prev) => ({ ...prev, sort: f.sort }),
    })
  }

  const { data: cps = [] } = useQuery({
    queryKey: ['content-providers'],
    queryFn: async () => (await contentProvidersApi.list()).data,
  })

  const { data: genres = [] } = useQuery({
    queryKey: ['genres'],
    queryFn: async () => (await taxonomyApi.listGenres()).data,
  })

  const { data, isLoading } = useQuery({
    queryKey: ['series', filters, pagination.pageIndex, pagination.pageSize],
    queryFn: async () =>
      (
        await seriesApi.list({
          search: filters.search || undefined,
          status: filters.status || undefined,
          cpId: filters.cpId || undefined,
          format: filters.format || undefined,
          genreId: filters.genreId || undefined,
          isArchived: filters.isArchived,
          sort: filters.sort,
          page: pagination.pageIndex + 1,
          perPage: pagination.pageSize,
        })
      ).data,
  })

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => seriesApi.duplicate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['series'] })
      toast.success('Series duplicated')
    },
  })

  const archiveMutation = useMutation({
    mutationFn: ({ id, archive }: { id: string; archive: boolean }) =>
      archive ? seriesApi.archive(id) : seriesApi.unarchive(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['series'] }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => seriesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['series'] })
      toast.success('Series removed')
      setDeleteTarget(null)
    },
  })

  const exportMutation = useMutation({
    mutationFn: async () => {
      const res = await seriesApi.exportCsvFiltered({
        search: filters.search || undefined,
        status: filters.status || undefined,
        cpId: filters.cpId || undefined,
        format: filters.format || undefined,
        genreId: filters.genreId || undefined,
        isArchived: filters.isArchived,
        sort: filters.sort,
      })
      const url = URL.createObjectURL(res.data as Blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'series.csv'
      a.click()
      URL.revokeObjectURL(url)
    },
  })

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize))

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
          eyebrow='Catalog'
          title='Series'
          description='Manage titles, metadata, licensing, and chapter pipelines across content providers.'
          actions={
            <>
              <Button
                variant='outline'
                className='rounded-full transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]'
                onClick={() => exportMutation.mutate()}
              >
                <DownloadIcon className='me-2 h-4 w-4' /> Export
              </Button>
              <Button
                className='group rounded-full px-6 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]'
                onClick={() => setCreateOpen(true)}
                disabled={!cps.length}
              >
                <PlusIcon className='me-2 h-4 w-4' />
                Add series
                <span className='ms-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary-foreground/10 transition-[transform] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-px'>
                  <ArrowRightIcon className='h-3.5 w-3.5' />
                </span>
              </Button>
            </>
          }
        />

        <SeriesFiltersPanel
          filters={filters}
          onChange={setFilters}
          genres={genres}
        />

        {isLoading ? (
          <Skeleton className='h-[420px] w-full rounded-[1.75rem]' />
        ) : items.length === 0 ? (
          <BezelCard innerClassName='flex min-h-48 flex-col items-start justify-center gap-3'>
            <p className='text-lg font-medium'>No series match these filters</p>
            <p className='max-w-md text-sm text-muted-foreground'>
              Adjust filters or create a new series to start building your catalog.
            </p>
            <Button className='rounded-full' onClick={() => setCreateOpen(true)}>
              Create first series
            </Button>
          </BezelCard>
        ) : (
          <BezelCard padding='sm' innerClassName='overflow-hidden p-0'>
            <Table data-stagger-rows>
              <TableHeader>
                <TableRow className='hover:bg-transparent'>
                  <TableHead className='w-[3.5rem]'>Cover</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead className='text-end'>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className='py-2'>
                      {s.thumbnailUrl ? (
                        <img
                          src={resolveMediaUrl(s.thumbnailUrl)}
                          alt=''
                          className='aspect-[2/3] h-12 w-auto rounded-md object-cover ring-1 ring-foreground/10'
                        />
                      ) : (
                        <div
                          className='flex aspect-[2/3] h-12 w-auto items-center justify-center rounded-md bg-muted/50 ring-1 ring-foreground/10'
                          aria-hidden
                        >
                          <span className='text-[10px] text-muted-foreground'>—</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className='font-medium'>
                      <Link
                        to='/series/$seriesId/edit'
                        params={{ seriesId: s.id }}
                        className='hover:underline'
                      >
                        {s.titleVn}
                      </Link>
                      {s.isArchived && (
                        <StatusPill status='hidden' className='ms-2' />
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusPill status={s.status} />
                    </TableCell>
                    <TableCell className='font-mono text-xs text-muted-foreground'>
                      {s.slug}
                    </TableCell>
                    <TableCell className='text-end'>
                      <div className='flex flex-wrap justify-end gap-1'>
                        <Button variant='outline' size='sm' className='rounded-full' asChild>
                          <Link to='/series/$seriesId/chapters' params={{ seriesId: s.id }}>
                            Chapters
                          </Link>
                        </Button>
                        <Button
                          variant='ghost'
                          size='icon'
                          onClick={() => duplicateMutation.mutate(s.id)}
                        >
                          <CopyIcon className='h-4 w-4' />
                        </Button>
                        <Button
                          variant='ghost'
                          size='sm'
                          onClick={() =>
                            archiveMutation.mutate({
                              id: s.id,
                              archive: !s.isArchived,
                            })
                          }
                        >
                          {s.isArchived ? 'Unarchive' : 'Archive'}
                        </Button>
                        <Button
                          variant='ghost'
                          size='icon'
                          className='text-destructive'
                          onClick={() =>
                            setDeleteTarget({ id: s.id, title: s.titleVn })
                          }
                        >
                          <TrashIcon className='h-4 w-4' />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </BezelCard>
        )}

        <div className='flex items-center justify-between text-sm text-muted-foreground'>
          <span className='tabular-nums'>
            {total} series · page {pagination.pageIndex + 1} of {pageCount}
          </span>
          <div className='flex gap-2'>
            <Button
              variant='outline'
              size='sm'
              className='rounded-full'
              disabled={pagination.pageIndex <= 0}
              onClick={() =>
                onPaginationChange({
                  ...pagination,
                  pageIndex: pagination.pageIndex - 1,
                })
              }
            >
              Previous
            </Button>
            <Button
              variant='outline'
              size='sm'
              className='rounded-full'
              disabled={pagination.pageIndex + 1 >= pageCount}
              onClick={() =>
                onPaginationChange({
                  ...pagination,
                  pageIndex: pagination.pageIndex + 1,
                })
              }
            >
              Next
            </Button>
          </div>
        </div>
      </Main>

      <SeriesCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={() => queryClient.invalidateQueries({ queryKey: ['series'] })}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent className='rounded-2xl'>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove series</AlertDialogTitle>
            <AlertDialogDescription>
              Soft-delete &quot;{deleteTarget?.title}&quot;? Chapters remain in storage but
              the series will disappear from active lists.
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
