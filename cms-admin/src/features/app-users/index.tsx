import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban } from 'lucide-react'
import { toast } from 'sonner'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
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
import { appUsersApi } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'

export function AppUsers() {
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['app-users'],
    queryFn: async () => (await appUsersApi.list({ perPage: 50 })).data,
  })

  const banMutation = useMutation({
    mutationFn: (id: string) => appUsersApi.ban(id, 'Violated terms'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app-users'] })
      toast.success('User banned')
    },
  })

  const items = data?.items ?? []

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
        {isLoading ? (
          <Skeleton className='h-[400px] w-full' />
        ) : (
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
                      {u.status !== 'banned' && (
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
        )}
      </Main>
    </>
  )
}
