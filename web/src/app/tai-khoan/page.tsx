'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, UserCircle } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { useAuthStore } from '@/stores/auth-store'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { FORM_SHELL } from '@/lib/layout'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { ThemeSegmented } from '@/components/ui/theme-toggle'
import { toast } from '@/components/ui/toast'
import { btnPrimarySm, btnTabActive } from '@/lib/button-styles'
import { cn } from '@/lib/utils'

const profileSchema = z.object({
  nickname: z.string().min(2, 'Biệt danh tối thiểu 2 ký tự').optional(),
  bio: z.string().max(500, 'Giới thiệu tối đa 500 ký tự').optional(),
})

const passwordSchema = z
  .object({
    currentPassword: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
    newPassword: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
    confirmPassword: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  })

const INPUT_CLASS =
  'mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition-shadow duration-300 focus:ring-2 focus:ring-accent/50'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-danger">{message}</p>
}

export default function AccountPage() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const setUser = useAuthStore((s) => s.setUser)
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<'profile' | 'password' | 'settings'>('profile')

  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: () => appApi.getProfile(),
    enabled: !!user && !user.isGuest,
  })

  const settingsQuery = useQuery({
    queryKey: ['settings'],
    queryFn: () => appApi.getSettings(),
    enabled: !!user && !user.isGuest && tab === 'settings',
  })

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    values: {
      nickname: profileQuery.data?.nickname ?? '',
      bio: profileQuery.data?.bio ?? '',
    },
  })

  const passwordForm = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  const updateProfile = useMutation({
    mutationFn: (data: z.infer<typeof profileSchema>) => appApi.updateProfile(data),
    onSuccess: (u) => {
      setUser(u)
      toast.success('Đã cập nhật hồ sơ')
      queryClient.invalidateQueries({ queryKey: ['profile'] })
    },
    onError: () => toast.error('Không thể cập nhật hồ sơ. Thử lại sau.'),
  })

  const updatePassword = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      appApi.updatePassword(data),
    onSuccess: () => {
      toast.success('Đã đổi mật khẩu')
      passwordForm.reset()
    },
    onError: () => toast.error('Không đổi được mật khẩu. Kiểm tra mật khẩu hiện tại.'),
  })

  const updateSettings = useMutation({
    mutationFn: (data: Parameters<typeof appApi.updateSettings>[0]) => appApi.updateSettings(data),
    onSuccess: () => {
      toast.success('Đã lưu cài đặt')
      queryClient.invalidateQueries({ queryKey: ['settings'] })
    },
    onError: () => toast.error('Không lưu được cài đặt. Thử lại sau.'),
  })

  if (!user || user.isGuest) {
    return (
      <PageTransition className={cn(FORM_SHELL, 'flex flex-1 items-center py-16')}>
        <EmptyState
          icon={UserCircle}
          title="Tài khoản"
          description="Đăng nhập để quản lý hồ sơ, mật khẩu và cài đặt thông báo."
          action={{ label: 'Đăng nhập', href: '/dang-nhap' }}
          className="w-full"
        />
      </PageTransition>
    )
  }

  const settings = settingsQuery.data

  return (
    <PageTransition className={cn(FORM_SHELL, 'py-6')}>
      <h1 className="text-2xl font-bold tracking-tight">Tài khoản</h1>
      <p className="mt-1 text-sm text-muted">{user.email ?? user.phone}</p>

      <div className="mt-6 flex gap-2" role="tablist" aria-label="Mục tài khoản">
        {(['profile', 'password', 'settings'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]',
              tab === t
                ? btnTabActive
                : 'bg-card text-muted ring-1 ring-border hover:text-foreground'
            )}
          >
            {t === 'profile' ? 'Hồ sơ' : t === 'password' ? 'Mật khẩu' : 'Cài đặt'}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <>
          {profileQuery.isLoading && (
            <div className="mt-6 space-y-4">
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-24 w-full rounded-lg" />
              <Skeleton className="h-9 w-20 rounded-lg" />
            </div>
          )}
          {profileQuery.isError && (
            <ErrorState
              className="mt-6"
              onRetry={() => profileQuery.refetch()}
              retrying={profileQuery.isRefetching}
            />
          )}
          {!profileQuery.isLoading && !profileQuery.isError && (
            <form
              onSubmit={profileForm.handleSubmit((d) => updateProfile.mutate(d))}
              className="mt-6 space-y-4"
            >
              <div>
                <label htmlFor="nickname" className="text-sm text-muted">
                  Biệt danh
                </label>
                <input
                  id="nickname"
                  {...profileForm.register('nickname')}
                  className={INPUT_CLASS}
                />
                <FieldError message={profileForm.formState.errors.nickname?.message} />
              </div>
              <div>
                <label htmlFor="bio" className="text-sm text-muted">
                  Giới thiệu
                </label>
                <textarea id="bio" {...profileForm.register('bio')} rows={3} className={INPUT_CLASS} />
                <FieldError message={profileForm.formState.errors.bio?.message} />
              </div>
              <button
                type="submit"
                disabled={updateProfile.isPending}
                className={btnPrimarySm}
              >
                {updateProfile.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                )}
                {updateProfile.isPending ? 'Đang lưu...' : 'Lưu'}
              </button>
            </form>
          )}
        </>
      )}

      {tab === 'password' && (
        <form
          onSubmit={passwordForm.handleSubmit((d) =>
            updatePassword.mutate({
              currentPassword: d.currentPassword,
              newPassword: d.newPassword,
            })
          )}
          className="mt-6 space-y-4"
        >
          {(
            [
              { field: 'currentPassword', label: 'Mật khẩu hiện tại' },
              { field: 'newPassword', label: 'Mật khẩu mới' },
              { field: 'confirmPassword', label: 'Xác nhận mật khẩu' },
            ] as const
          ).map(({ field, label }) => (
            <div key={field}>
              <label htmlFor={field} className="text-sm text-muted">
                {label}
              </label>
              <input
                id={field}
                {...passwordForm.register(field)}
                type="password"
                autoComplete={field === 'currentPassword' ? 'current-password' : 'new-password'}
                className={INPUT_CLASS}
              />
              <FieldError message={passwordForm.formState.errors[field]?.message} />
            </div>
          ))}
          <button
            type="submit"
            disabled={updatePassword.isPending}
            className={btnPrimarySm}
          >
            {updatePassword.isPending && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
            )}
            {updatePassword.isPending ? 'Đang đổi...' : 'Đổi mật khẩu'}
          </button>
        </form>
      )}

      {tab === 'settings' && (
        <div className="mt-6 space-y-6 text-sm">
          <div>
            <p className="text-sm text-muted">Giao diện</p>
            <div className="mt-2">
              <ThemeSegmented />
            </div>
          </div>

          {settingsQuery.isLoading && (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full rounded-lg" />
              ))}
            </div>
          )}
          {settingsQuery.isError && (
            <ErrorState
              onRetry={() => settingsQuery.refetch()}
              retrying={settingsQuery.isRefetching}
            />
          )}
          {settings && (
            <div className="space-y-1 divide-y divide-border/40 rounded-xl bg-card/50 px-4 ring-1 ring-border/40">
              {(
                [
                  { key: 'notifyNewChapter', label: 'Thông báo chương mới' },
                  { key: 'notifyPromo', label: 'Thông báo khuyến mãi' },
                  { key: 'notifySystem', label: 'Thông báo hệ thống' },
                  { key: 'downloadWifiOnly', label: 'Chỉ tải qua WiFi' },
                ] as const
              ).map(({ key, label }) => (
                <label key={key} className="flex items-center justify-between py-3">
                  {label}
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-accent"
                    checked={settings[key]}
                    disabled={updateSettings.isPending}
                    onChange={(e) => updateSettings.mutate({ [key]: e.target.checked })}
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => logout()}
        className="mt-10 text-sm text-danger transition-colors hover:underline"
      >
        Đăng xuất
      </button>
    </PageTransition>
  )
}
