import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Download, Eye, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConfigDrawer } from '@/components/config-drawer'
import { CmsDataTable } from '@/components/cms/cms-data-table'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { contentProvidersApi, type ContentProvider } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { usePermission } from '@/hooks/usePermission'
import { CPFormDialog } from './components/cp-form-dialog'

export function ContentProviders() {
  const { t } = useTranslation('contentProviders')
  const { t: tc } = useTranslation('common')
  const { t: tw } = useTranslation('workflow', { keyPrefix: 'status' })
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
        <CmsDataTable
          search={{
            value: search,
            onChange: (value) => {
              setSearch(value)
              setPage(1)
            },
          }}
          filters={
            <Select
              value={statusFilter || 'all'}
              onValueChange={(value) => {
                setStatusFilter(value === 'all' ? '' : value)
                setPage(1)
              }}
            >
              <SelectTrigger className='h-10 w-[160px]'>
                <SelectValue placeholder={tc('allStatuses')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>{tc('allStatuses')}</SelectItem>
                <SelectItem value='active'>{tw('active')}</SelectItem>
                <SelectItem value='inactive'>{tw('inactive')}</SelectItem>
                <SelectItem value='suspended'>{tw('suspended')}</SelectItem>
              </SelectContent>
            </Select>
          }
          isLoading={isLoading}
          pagination={{ page, pageSize, total, label: t('paginationLabel'), onPageChange: setPage }}
          staggerRows
        >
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
                    <div className='flex items-center justify-end gap-1'>
                      <Button variant='ghost' size='icon' className='h-8 w-8' asChild>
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
