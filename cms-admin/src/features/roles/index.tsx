import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { rolesApi } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { useAuthStore } from '@/stores/auth-store'

export function Roles() {
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()
  const isSuperAdmin = useAuthStore((s) => s.auth.user?.role === 'Super Admin')
  const [dirty, setDirty] = useState<Record<string, Set<string>>>({})

  const { data: roles = [], isLoading: rolesLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: async () => (await rolesApi.list()).data,
  })

  const { data: permissions = [], isLoading: permsLoading } = useQuery({
    queryKey: ['permissions'],
    queryFn: async () => (await rolesApi.listPermissions()).data,
  })

  const { data: matrix = {} } = useQuery({
    queryKey: ['permissions-matrix'],
    queryFn: async () => (await rolesApi.permissionsMatrix()).data,
  })

  const effectiveMatrix = useMemo(() => {
    const m: Record<string, Set<string>> = {}
    for (const role of roles) {
      m[role.id] = new Set(dirty[role.id] ?? matrix[role.id] ?? [])
    }
    return m
  }, [roles, matrix, dirty])

  const saveMutation = useMutation({
    mutationFn: async (roleId: string) => {
      const ids = Array.from(effectiveMatrix[roleId] ?? [])
      return rolesApi.setPermissions(roleId, ids)
    },
    onSuccess: (_, roleId) => {
      queryClient.invalidateQueries({ queryKey: ['permissions-matrix'] })
      setDirty((d) => {
        const next = { ...d }
        delete next[roleId]
        return next
      })
      toast.success('Permissions saved')
    },
  })

  const createRoleMutation = useMutation({
    mutationFn: () => rolesApi.create(`Custom Role ${Date.now().toString(36)}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['roles'] }),
  })

  const toggle = (roleId: string, permId: string, checked: boolean) => {
    setDirty((d) => {
      const base = new Set(d[roleId] ?? matrix[roleId] ?? [])
      if (checked) base.add(permId)
      else base.delete(permId)
      return { ...d, [roleId]: base }
    })
  }

  const isLoading = rolesLoading || permsLoading

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main ref={containerRef} className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div className='flex justify-between items-end'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>Roles & Permissions</h2>
            <p className='text-muted-foreground'>Editable permission matrix.</p>
          </div>
          {isSuperAdmin && (
            <Button onClick={() => createRoleMutation.mutate()}>
              <Plus className='me-2 h-4 w-4' /> Custom Role
            </Button>
          )}
        </div>
        {isLoading ? (
          <Skeleton className='h-[400px] w-full' />
        ) : (
          <div className='overflow-x-auto rounded-md border' data-stagger-rows>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='min-w-[200px]'>Permission</TableHead>
                  {roles.map((r) => (
                    <TableHead key={r.id} className='text-center text-xs min-w-[100px]'>
                      <div>{r.name}</div>
                      {dirty[r.id] && isSuperAdmin && r.name !== 'Super Admin' && (
                        <Button size='sm' variant='link' className='h-auto p-0 text-xs' onClick={() => saveMutation.mutate(r.id)}>
                          Save
                        </Button>
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {permissions.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className='font-mono text-xs'>{p.code}</TableCell>
                    {roles.map((r) => {
                      const checked = r.name === 'Super Admin' || effectiveMatrix[r.id]?.has(p.id)
                      return (
                        <TableCell key={r.id} className='text-center'>
                          <Checkbox
                            disabled={!isSuperAdmin || r.name === 'Super Admin'}
                            checked={checked}
                            onCheckedChange={(v) => toggle(r.id, p.id, !!v)}
                          />
                        </TableCell>
                      )
                    })}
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
