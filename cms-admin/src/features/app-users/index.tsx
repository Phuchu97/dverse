import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { BezelCard } from '@/components/cms/bezel-card'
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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { appUsersApi } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { usePermission } from '@/hooks/usePermission'

export function AppUsers() {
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
      toast.success('User banned')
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
      <Main ref={containerRef} className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div>
          <h2 className='text-2xl font-bold tracking-tight'>App Users</h2>
          <p className='text-muted-foreground'>End-user accounts and moderation.</p>
        </div>

        <BezelCard padding='sm' innerClassName='grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_12rem]'>
          <div className='grid gap-1.5'>
            <Label className='text-[11px] uppercase tracking-wider text-muted-foreground'>
              Search
            </Label>
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder='Nickname, email, or phone'
              className='h-10'
            />
          </div>
          <div className='grid gap-1.5'>
            <Label className='text-[11px] uppercase tracking-wider text-muted-foreground'>
              Status
            </Label>
            <Select
              value={statusFilter || 'all'}
              onValueChange={(value) => {
                setStatusFilter(value === 'all' ? '' : value)
                setPage(1)
              }}
            >
              <SelectTrigger className='h-10 w-full'>
                <SelectValue placeholder='All statuses' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>All statuses</SelectItem>
                <SelectItem value='active'>Active</SelectItem>
                <SelectItem value='banned'>Banned</SelectItem>
                <SelectItem value='merged'>Merged</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </BezelCard>

        {isLoading ? (
          <Skeleton className='h-[400px] w-full' />
        ) : (
          <div className='space-y-4'>
          <div className='rounded-md border' data-stagger-rows>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nickname</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className='text-end'>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className='font-medium'>{u.nickname || '—'}</TableCell>
                    <TableCell>{u.email || '—'}</TableCell>
                    <TableCell>{u.source}</TableCell>
                    <TableCell>
                      <Badge variant={u.status === 'active' ? 'default' : 'destructive'}>
                        {u.status}
                      </Badge>
                    </TableCell>
                    <TableCell className='text-end'>
                      {canBan && u.status !== 'banned' && (
                        <Button
                          variant='destructive'
                          size='sm'
                          onClick={() => banMutation.mutate(u.id)}
                          disabled={banMutation.isPending}
                        >
                          <Ban className='me-1 h-4 w-4' /> Ban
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
            label='users'
            onPageChange={setPage}
          />
          </div>
        )}
      </Main>
    </>
  )
}
