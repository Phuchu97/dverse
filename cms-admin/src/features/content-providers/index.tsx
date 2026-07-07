import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Download, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConfigDrawer } from '@/components/config-drawer'
import { CmsTablePagination } from '@/components/cms/cms-table-pagination'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { contentProvidersApi, type ContentProvider } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { usePermission } from '@/hooks/usePermission'
import { CPFormDialog } from './components/cp-form-dialog'

export function ContentProviders() {
  const { t } = useTranslation('contentProviders')
  const { t: tc } = useTranslation('common')
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()
  const canCreate = usePermission('cp_management.create')
  const canEdit = usePermission('cp_management.edit')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ContentProvider | null>(null)
  const [page, setPage] = useState(1)
  const pageSize = 20

  const { data, isLoading } = useQuery({
    queryKey: ['content-providers', search, statusFilter, page, pageSize],
    queryFn: async () =>
      (
        await contentProvidersApi.list({
          search,
          status: statusFilter || undefined,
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
      <Main ref={containerRef} className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div className='flex flex-wrap items-end justify-between gap-2'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>{t('title')}</h2>
            <p className='text-muted-foreground'>{t('description')}</p>
          </div>
          <div className='flex gap-2'>
            <Button variant='outline' onClick={() => exportMutation.mutate()}>
              <Download className='me-2 h-4 w-4' /> {tc('export')}
            </Button>
            {canCreate && (
              <Button onClick={() => { setEditing(null); setDialogOpen(true) }}>
                <Plus className='me-2 h-4 w-4' /> {t('addCp')}
              </Button>
            )}
          </div>
        </div>
        <div className='flex gap-2'>
          <Input placeholder={tc('searchPlaceholder')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className='max-w-xs' />
          <Input placeholder={tc('statusFilter')} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className='max-w-[140px]' />
        </div>
        {isLoading ? (
          <Skeleton className='h-[400px] w-full' />
        ) : (
          <div className='space-y-4'>
          <div className='rounded-md border' data-stagger-rows>
            <Table>
              <TableHeader>
                <TableRow>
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
                    <TableCell className='font-medium'>
                      <Link to='/content-providers/$cpId' params={{ cpId: cp.id }} className='hover:underline'>
                        {cp.name}
                      </Link>
                    </TableCell>
                    <TableCell>{cp.contactEmail || '—'}</TableCell>
                    <TableCell>
                      <Badge variant={cp.status === 'active' ? 'default' : 'secondary'}>
                        {cp.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(cp.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className='text-end'>
                      {canEdit && (
                        <Button variant='ghost' size='sm' onClick={() => { setEditing(cp); setDialogOpen(true) }}>
                          {tc('edit')}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <CmsTablePagination
            page={page}
            pageSize={pageSize}
            total={total}
            label={t('paginationLabel')}
            onPageChange={setPage}
          />
          </div>
        )}
      </Main>
      <CPFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        cp={editing}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ['content-providers'] })}
      />
    </>
  )
}
