import { Fragment, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { rolesApi } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import {
  usePermissionLabel,
  usePermissionModuleLabel,
} from '@/hooks/use-permission-label'
import { useRoleLabel } from '@/hooks/use-role-label'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CmsDataTable } from '@/components/cms/cms-data-table'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { groupPermissionsByModule } from './lib/group-permissions'

export function Roles() {
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()
  const { t } = useTranslation('roles')
  const { t: tc } = useTranslation('common')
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
      toast.success(t('saveSuccess'))
    },
    onError: () => toast.error(t('saveError')),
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
  const permissionGroups = useMemo(
    () => groupPermissionsByModule(permissions),
    [permissions]
  )
  const roleCount = roles.length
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
      <Main
        ref={containerRef}
        className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'
      >
        <CmsPageHeader
          title={t('title')}
          description={t('description')}
          actions={
            isSuperAdmin ? (
              <Button
                disabled={!hasChanges || saveMutation.isPending}
                onClick={saveAllChanges}
              >
                {saveMutation.isPending ? tc('saving') : tc('saveChanges')}
              </Button>
            ) : undefined
          }
        />
        <CmsDataTable
          isLoading={isLoading}
          staggerRows
          className='overflow-x-auto'
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='min-w-[200px]'>
                  {tc('permission')}
                </TableHead>
                {roles.map((r) => (
                  <TableHead
                    key={r.id}
                    className='min-w-[100px] text-center text-xs'
                  >
                    <RoleColumnLabel name={r.name} />
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {permissionGroups.map((group) => (
                <Fragment key={group.module}>
                  <TableRow className='bg-muted/30 hover:bg-muted/30'>
                    <TableCell
                      colSpan={roleCount + 1}
                      className='py-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase'
                    >
                      <ModuleGroupLabel module={group.module} />
                    </TableCell>
                  </TableRow>
                  {group.items.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className='min-w-[240px]'>
                        <PermissionRowLabel code={p.code} />
                      </TableCell>
                      {roles.map((r) => {
                        const checked =
                          r.name === 'Super Admin' ||
                          effectiveMatrix[r.id]?.has(p.id)
                        return (
                          <TableCell key={r.id} className='text-center'>
                            <Checkbox
                              disabled={
                                !isSuperAdmin || r.name === 'Super Admin'
                              }
                              checked={checked}
                              onCheckedChange={(v) => toggle(r.id, p.id, !!v)}
                            />
                          </TableCell>
                        )
                      })}
                    </TableRow>
                  ))}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </CmsDataTable>
      </Main>
    </>
  )
}

function RoleColumnLabel({ name }: { name: string }) {
  const label = useRoleLabel(name)
  return <>{label}</>
}

function ModuleGroupLabel({ module }: { module: string }) {
  const label = usePermissionModuleLabel(module)
  return <>{label}</>
}

function PermissionRowLabel({ code }: { code: string }) {
  const label = usePermissionLabel(code)
  return (
    <div className='space-y-0.5' title={code}>
      <span className='text-sm leading-snug font-medium'>{label}</span>
      {/* <span className='block font-mono text-[10px] text-muted-foreground'>
        {code}
      </span> */}
    </div>
  )
}
