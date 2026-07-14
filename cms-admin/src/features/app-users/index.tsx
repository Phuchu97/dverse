import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { appUsersApi } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { usePermission } from '@/hooks/usePermission'
import { Badge } from '@/components/ui/badge'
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
import {
  CmsDataTable,
  CmsDataTableFilterField,
  CmsDataTableFilterPanel,
} from '@/components/cms/cms-data-table'
import { CmsListEmptyState } from '@/components/cms/cms-list-empty-state'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

export function AppUsers() {
  const { t } = useTranslation('appUsers')
  const { t: tc } = useTranslation('common')
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()
  const canBan = usePermission('user.ban')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 20

  const { data, isLoading } = useQuery({
    queryKey: ['app-users', search, statusFilter, page, pageSize],
    queryFn: async () =>
      (
        await appUsersApi.list({
          search: search || undefined,
          status: statusFilter || undefined,
          page,
          perPage: pageSize,
        })
      ).data,
  })

  const banMutation = useMutation({
    mutationFn: (id: string) => appUsersApi.ban(id, 'Violated terms'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app-users'] })
      toast.success(t('userBanned'))
    },
  })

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
        <CmsPageHeader title={t('title')} description={t('description')} />

        <CmsDataTable
          filterPanel={
            <CmsDataTableFilterPanel className='grid-cols-1 gap-4 sm:grid-cols-2'>
              <CmsDataTableFilterField label={tc('search')}>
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
              <CmsDataTableFilterField label={tc('status')}>
                <Select
                  value={statusFilter || 'all'}
                  onValueChange={(value) => {
                    setStatusFilter(value === 'all' ? '' : value)
                    setPage(1)
                  }}
                >
                  <SelectTrigger className='h-10 w-full'>
                    <SelectValue placeholder={tc('allStatuses')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>{tc('allStatuses')}</SelectItem>
                    <SelectItem value='active'>Active</SelectItem>
                    <SelectItem value='banned'>Banned</SelectItem>
                    <SelectItem value='merged'>Merged</SelectItem>
                  </SelectContent>
                </Select>
              </CmsDataTableFilterField>
            </CmsDataTableFilterPanel>
          }
          isLoading={isLoading}
          isEmpty={!isLoading && items.length === 0}
          hasActiveFilters={Boolean(search.trim() || statusFilter)}
          searchQuery={search}
          onClearFilters={() => {
            setSearch('')
            setStatusFilter('')
            setPage(1)
          }}
          empty={
            <CmsListEmptyState
              title={t('empty.title')}
              description={t('empty.description')}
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
                <TableHead>{t('columns.nickname')}</TableHead>
                <TableHead>{t('columns.email')}</TableHead>
                <TableHead>{t('columns.source')}</TableHead>
                <TableHead>{t('columns.status')}</TableHead>
                <TableHead className='text-end'>{tc('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className='font-medium'>
                    {u.nickname || '—'}
                  </TableCell>
                  <TableCell>{u.email || '—'}</TableCell>
                  <TableCell>{u.source}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        u.status === 'active' ? 'default' : 'destructive'
                      }
                    >
                      {u.status}
                    </Badge>
                  </TableCell>
                  <TableCell className='text-end'>
                    {canBan && u.status !== 'banned' && (
                      <Button
                        variant='destructive'
                        size='icon'
                        className='h-8 w-8'
                        title={tc('ban')}
                        onClick={() => banMutation.mutate(u.id)}
                        disabled={banMutation.isPending}
                      >
                        <Ban className='h-4 w-4' />
                        <span className='sr-only'>{tc('ban')}</span>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CmsDataTable>
      </Main>
    </>
  )
}
