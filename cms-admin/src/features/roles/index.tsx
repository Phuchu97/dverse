import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
    mutationFn: async (
      updates: { roleId: string; permissionIds: string[] }[]
    ) => {
      await Promise.all(
        updates.map(({ roleId, permissionIds }) =>
          rolesApi.setPermissions(roleId, permissionIds)
        )
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['permissions-matrix'] })
      setDirty({})
      toast.success('Permissions saved')
    },
    onError: () => toast.error('Could not save permissions'),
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
  const hasChanges = useMemo(() => {
    return Object.entries(dirty).some(([roleId, permSet]) => {
      const original = new Set(matrix[roleId] ?? [])
      if (permSet.size !== original.size) return true
      for (const id of permSet) {
        if (!original.has(id)) return true
      }
      return false
    })
  }, [dirty, matrix])

  const saveAllChanges = () => {
    const roleIds = Object.keys(dirty).filter((id) => {
      const role = roles.find((r) => r.id === id)
      if (role?.name === 'Super Admin') return false
      const original = new Set(matrix[id] ?? [])
      const current = dirty[id]
      if (!current || current.size !== original.size) return true
      for (const permId of current) {
        if (!original.has(permId)) return true
      }
      return false
    })
    if (!roleIds.length) return
    saveMutation.mutate(
      roleIds.map((roleId) => ({
        roleId,
        permissionIds: Array.from(effectiveMatrix[roleId] ?? []),
      }))
    )
  }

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
            <Button
              disabled={!hasChanges || saveMutation.isPending}
              onClick={saveAllChanges}
            >
              {saveMutation.isPending ? 'Saving...' : 'Save changes'}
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
                      {r.name}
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
