import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LogOut, Shield } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { cmsAuthApi } from '@/lib/api/cms-auth'
import { useAuthStore } from '@/stores/auth-store'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmDialog } from '@/components/confirm-dialog'
import useDialogState from '@/hooks/use-dialog-state'

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className='flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between'>
      <span className='text-sm text-muted-foreground'>{label}</span>
      <span className='text-sm font-medium'>{value}</span>
    </div>
  )
}

export function AccountOverview() {
  const { t } = useTranslation('settings', { keyPrefix: 'account' })
  const { t: tr } = useTranslation('roles', { keyPrefix: 'roleLabels' })
  const { t: tc } = useTranslation('common')
  const queryClient = useQueryClient()
  const setUser = useAuthStore((s) => s.auth.setUser)
  const user = useAuthStore((s) => s.auth.user)
  const [logoutAllOpen, setLogoutAllOpen] = useDialogState()

  const { isLoading } = useQuery({
    queryKey: ['cms-auth', 'me'],
    queryFn: async () => {
      const res = await cmsAuthApi.me()
      setUser(res.data)
      return res.data
    },
    enabled: Boolean(useAuthStore.getState().auth.accessToken),
  })

  const logoutAllMutation = useMutation({
    mutationFn: () => cmsAuthApi.logoutAll(),
    onSuccess: () => {
      toast.success(t('logoutAllSuccess'))
      setLogoutAllOpen(null)
      queryClient.invalidateQueries({ queryKey: ['cms-auth', 'me'] })
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  if (isLoading && !user) {
    return (
      <div className='space-y-4'>
        <Skeleton className='h-16 w-16 rounded-full' />
        <Skeleton className='h-4 w-48' />
        <Skeleton className='h-4 w-64' />
      </div>
    )
  }

  if (!user) return null

  const roleLabel = tr(user.role as never, { defaultValue: user.role })

  return (
    <>
      <div className='space-y-6'>
        <div className='flex items-center gap-4'>
          <Avatar className='h-16 w-16'>
            <AvatarFallback className='text-lg'>
              {initials(user.name) || 'U'}
            </AvatarFallback>
          </Avatar>
          <div className='min-w-0'>
            <h4 className='truncate text-lg font-semibold'>{user.name}</h4>
            <p className='truncate text-sm text-muted-foreground'>{user.email}</p>
          </div>
        </div>

        <Separator />

        <div className='space-y-4 rounded-lg border p-4'>
          <InfoRow label={t('email')} value={user.email} />
          <InfoRow
            label={t('role')}
            value={
              <Badge variant='secondary' className='gap-1'>
                <Shield className='h-3 w-3' />
                {roleLabel}
              </Badge>
            }
          />
          {user.cpIds.length > 0 && (
            <InfoRow
              label={t('assignedCps')}
              value={t('assignedCpsCount', { count: user.cpIds.length })}
            />
          )}
          <InfoRow
            label={t('permissions')}
            value={t('permissionsCount', {
              count: user.permissions.length,
            })}
          />
        </div>

        <div className='space-y-3 rounded-lg border border-dashed p-4'>
          <div>
            <p className='text-sm font-medium'>{t('passwordTitle')}</p>
            <p className='text-sm text-muted-foreground'>{t('passwordDesc')}</p>
          </div>
        </div>

        <div className='space-y-3 rounded-lg border p-4'>
          <div>
            <p className='text-sm font-medium'>{t('sessionsTitle')}</p>
            <p className='text-sm text-muted-foreground'>{t('sessionsDesc')}</p>
          </div>
          <Button
            type='button'
            variant='outline'
            className='gap-2 text-[#FF0000] hover:text-[#FF0000]'
            onClick={() => setLogoutAllOpen(true)}
          >
            <LogOut className='h-4 w-4' />
            {t('logoutAll')}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={!!logoutAllOpen}
        onOpenChange={(open) => !open && setLogoutAllOpen(null)}
        title={t('logoutAllTitle')}
        desc={t('logoutAllDesc')}
        confirmText={t('AcceptLogout')}
        destructive
        handleConfirm={() => logoutAllMutation.mutate()}
        isLoading={logoutAllMutation.isPending}
      />
    </>
  )
}
