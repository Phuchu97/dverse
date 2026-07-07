import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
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
import { ContentProviderMultiSelect } from '@/components/cms/content-provider-multi-select'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { cmsUsersApi, rolesApi, type CmsUser } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { usePermission } from '@/hooks/usePermission'
import { useRoleLabel } from '@/hooks/use-role-label'

export function CmsUsers() {
  const { t } = useTranslation('cmsUsers')
  const { t: tc } = useTranslation('common')
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()
  const canCreate = usePermission('cms_user.create')
  const canEdit = usePermission('cms_user.edit')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CmsUser | null>(null)
  const [form, setForm] = useState({ name: '', email: '', password: '', roleId: '', status: 'active' })
  const [selectedCPs, setSelectedCPs] = useState<string[]>([])
  const [page, setPage] = useState(1)
  const pageSize = 20

  const { data, isLoading } = useQuery({
    queryKey: ['cms-users', page, pageSize],
    queryFn: async () => (await cmsUsersApi.list({ page, perPage: pageSize })).data,
  })

  const users = data?.items ?? []
  const total = data?.total ?? 0

  const { data: roles = [] } = useQuery({
    queryKey: ['roles'],
    queryFn: async () => (await rolesApi.list()).data,
  })

  const openEdit = async (user: CmsUser) => {
    setEditing(user)
    setForm({ name: user.name, email: user.email, password: '', roleId: user.roleId, status: user.status })
    const res = await cmsUsersApi.getCPAssignments(user.id)
    setSelectedCPs(res.data.cpIds)
    setDialogOpen(true)
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        await cmsUsersApi.update(editing.id, {
          name: form.name,
          email: form.email,
          roleId: form.roleId,
          status: form.status,
        })
        await cmsUsersApi.setCPAssignments(editing.id, selectedCPs)
        if (form.password) await cmsUsersApi.resetPassword(editing.id, form.password)
      } else {
        const created = await cmsUsersApi.create({
          name: form.name,
          email: form.email,
          password: form.password || 'changeme123',
          roleId: form.roleId,
          status: form.status,
        })
        if (selectedCPs.length) {
          await cmsUsersApi.setCPAssignments(created.data.id, selectedCPs)
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cms-users'] })
      toast.success(t('userSaved'))
      setDialogOpen(false)
    },
    onError: (e: Error) => toast.error(e.message),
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
          {canCreate && (
            <Button onClick={() => {
              setEditing(null)
              setForm({ name: '', email: '', password: '', roleId: roles[0]?.id ?? '', status: 'active' })
              setSelectedCPs([])
              setDialogOpen(true)
            }}>
              <Plus className='me-2 h-4 w-4' /> {t('addUser')}
            </Button>
          )}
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
                  <TableHead>{t('columns.email')}</TableHead>
                  <TableHead>{t('columns.role')}</TableHead>
                  <TableHead>{t('columns.status')}</TableHead>
                  <TableHead className='text-end'>{tc('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className='font-medium'>{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <RoleColumnLabel name={u.role?.name ?? u.roleId} />
                    </TableCell>
                    <TableCell><Badge>{u.status}</Badge></TableCell>
                    <TableCell className='text-end'>
                      {canEdit && (
                        <Button variant='ghost' size='sm' onClick={() => openEdit(u)}>{tc('edit')}</Button>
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
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className='max-w-lg'>
          <DialogHeader>
            <DialogTitle>{editing ? t('dialog.editTitle') : t('dialog.createTitle')}</DialogTitle>
          </DialogHeader>
          <div className='grid gap-3'>
            <div className='grid gap-1'><Label>{tc('name')}</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className='grid gap-1'><Label>{tc('email')}</Label>
              <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className='grid gap-1'><Label>{editing ? t('dialog.newPasswordOptional') : tc('password')}</Label>
              <Input type='password' value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
            <div className='grid gap-1'><Label>{tc('role')}</Label>
              <Select value={form.roleId} onValueChange={(v) => setForm({ ...form, roleId: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {roles.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className='grid gap-1'>
              <Label>{t('dialog.assignedCps')}</Label>
              <ContentProviderMultiSelect
                value={selectedCPs}
                onChange={setSelectedCPs}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant='outline' onClick={() => setDialogOpen(false)}>{tc('cancel')}</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>{tc('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function RoleColumnLabel({ name }: { name: string }) {
  const label = useRoleLabel(name)
  return <>{label}</>
}
