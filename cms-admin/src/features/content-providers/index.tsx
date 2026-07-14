import { useState } from 'react'
import { ArrowRightIcon, PlusIcon } from '@radix-ui/react-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Download, Eye, Pencil, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { contentProvidersApi, type ContentProvider } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { resolveMediaUrl } from '@/lib/media-url'
import { usePermission } from '@/hooks/usePermission'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CmsDataTable } from '@/components/cms/cms-data-table'
import { CmsListEmptyState } from '@/components/cms/cms-list-empty-state'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import {
  ContentProviderFiltersPanel,
  DEFAULT_CP_FILTERS,
  hasActiveCpFilters,
  type ContentProviderFilters,
} from './components/cp-filters'
import { CPFormDialog } from './components/cp-form-dialog'

export function ContentProviders() {
  const { t } = useTranslation('contentProviders')
  const { t: tc } = useTranslation('common')
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()
  const canCreate = usePermission('cp_management.create')
  const canEdit = usePermission('cp_management.edit')
  const [filters, setFilters] =
    useState<ContentProviderFilters>(DEFAULT_CP_FILTERS)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ContentProvider | null>(null)
  const [page, setPage] = useState(1)
  const pageSize = 20

  const updateFilters = (next: ContentProviderFilters) => {
    setFilters(next)
    setPage(1)
  }

  const { data, isLoading } = useQuery({
    queryKey: ['content-providers', filters, page, pageSize],
    queryFn: async () =>
      (
        await contentProvidersApi.list({
          search: filters.search.trim() || undefined,
          contactEmail: filters.contactEmail.trim() || undefined,
          status: filters.status || undefined,
          dateFrom: filters.dateFrom || undefined,
          dateTo: filters.dateTo || undefined,
          page,
          perPage: pageSize,
        })
      ).data,
  })

  const items = data?.items ?? []
  const total = data?.total ?? 0

  const exportMutation = useMutation({
    mutationFn: async () => {
      const res = await contentProvidersApi.exportCsv()
      const url = URL.createObjectURL(res.data as Blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'content-providers.csv'
      a.click()
      URL.revokeObjectURL(url)
    },
    onSuccess: () => toast.success(t('exportStarted')),
  })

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
          title={t('title')}
          description={t('description')}
          actions={
            <>
              <Button variant='outline' onClick={() => exportMutation.mutate()}>
                <Download className='me-2 h-4 w-4' /> {tc('export')}
              </Button>
              {canCreate && (
                <Button
                  className='group px-6 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]'
                  onClick={() => {
                    setEditing(null)
                    setDialogOpen(true)
                  }}
                >
                  <PlusIcon className='me-2 h-4 w-4' />
                  {t('addCp')}
                  <span className='ms-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary-foreground/10 transition-[transform] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-px'>
                    <ArrowRightIcon className='h-3.5 w-3.5' />
                  </span>
                </Button>
              )}
            </>
          }
        />

        <CmsDataTable
          filterPanel={
            <ContentProviderFiltersPanel
              filters={filters}
              onChange={updateFilters}
            />
          }
          isLoading={isLoading}
          isEmpty={!isLoading && items.length === 0}
          hasActiveFilters={hasActiveCpFilters(filters)}
          searchQuery={filters.search || filters.contactEmail}
          onClearFilters={() => updateFilters(DEFAULT_CP_FILTERS)}
          empty={
            <CmsListEmptyState
              title={t('empty.title')}
              description={t('empty.description')}
              action={
                canCreate ? (
                  <Button
                    onClick={() => {
                      setEditing(null)
                      setDialogOpen(true)
                    }}
                  >
                    <Plus className='me-2 h-4 w-4' />
                    {t('addCp')}
                  </Button>
                ) : undefined
              }
            />
          }
          pagination={{
            page,
            pageSize,
            total,
            label: t('paginationLabel'),
            onPageChange: setPage,
          }}
          staggerRows
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-20'>{t('columns.logo')}</TableHead>
                <TableHead>{t('columns.name')}</TableHead>
                <TableHead>{t('columns.contact')}</TableHead>
                <TableHead>{t('columns.status')}</TableHead>
                <TableHead>{t('columns.created')}</TableHead>
                <TableHead className='text-end'>{tc('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((cp) => (
                <TableRow key={cp.id}>
                  <TableCell className='py-2 pe-4'>
                    {cp.logoUrl ? (
                      <img
                        src={resolveMediaUrl(cp.logoUrl)}
                        alt=''
                        className='aspect-square h-12 w-auto rounded-md object-cover ring-1 ring-foreground/10'
                      />
                    ) : (
                      <div
                        className='flex aspect-square h-12 w-auto items-center justify-center rounded-md bg-muted/50 ring-1 ring-foreground/10'
                        aria-hidden
                      >
                        <span className='text-[10px] text-muted-foreground'>
                          —
                        </span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className='font-medium'>
                    <Link
                      to='/content-providers/$cpId'
                      params={{ cpId: cp.id }}
                      className='hover:underline'
                    >
                      {cp.name}
                    </Link>
                  </TableCell>
                  <TableCell>{cp.contactEmail || '—'}</TableCell>
                  <TableCell>
                    <Badge
                      variant={cp.status === 'active' ? 'default' : 'secondary'}
                    >
                      {cp.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(cp.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className='text-end'>
                    <div className='flex items-center justify-end gap-1'>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-8 w-8'
                        asChild
                      >
                        <Link
                          to='/content-providers/$cpId'
                          params={{ cpId: cp.id }}
                          title={t('viewDetail')}
                        >
                          <Eye className='h-4 w-4' />
                          <span className='sr-only'>{t('viewDetail')}</span>
                        </Link>
                      </Button>
                      {canEdit && (
                        <Button
                          variant='ghost'
                          size='icon'
                          className='h-8 w-8'
                          title={tc('edit')}
                          onClick={() => {
                            setEditing(cp)
                            setDialogOpen(true)
                          }}
                        >
                          <Pencil className='h-4 w-4' />
                          <span className='sr-only'>{tc('edit')}</span>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CmsDataTable>
      </Main>
      <CPFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        cp={editing}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ['content-providers'] })
          queryClient.invalidateQueries({ queryKey: ['content-provider'] })
        }}
      />
    </>
  )
}
