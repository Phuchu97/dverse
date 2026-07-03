'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { appApi } from '@/lib/api/app'
import { useAuthStore } from '@/stores/auth-store'
import { PageTransition } from '@/lib/gsap/PageTransition'
import Link from 'next/link'

const profileSchema = z.object({
  nickname: z.string().min(2).optional(),
  bio: z.string().max(500).optional(),
})

const passwordSchema = z
  .object({
    currentPassword: z.string().min(6),
    newPassword: z.string().min(6),
    confirmPassword: z.string().min(6),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  })

export default function AccountPage() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const setUser = useAuthStore((s) => s.setUser)
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<'profile' | 'password' | 'settings'>('profile')
  const [message, setMessage] = useState('')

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
      setMessage('Đã cập nhật hồ sơ')
      queryClient.invalidateQueries({ queryKey: ['profile'] })
    },
  })

  const updatePassword = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      appApi.updatePassword(data),
    onSuccess: () => {
      setMessage('Đã đổi mật khẩu')
      passwordForm.reset()
    },
  })

  const updateSettings = useMutation({
    mutationFn: (data: Parameters<typeof appApi.updateSettings>[0]) => appApi.updateSettings(data),
    onSuccess: () => {
      setMessage('Đã lưu cài đặt')
      queryClient.invalidateQueries({ queryKey: ['settings'] })
    },
  })

  if (!user || user.isGuest) {
    return (
      <PageTransition className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">Tài khoản</h1>
        <p className="mt-2 text-sm text-muted">Đăng nhập để quản lý tài khoản.</p>
        <Link
          href="/dang-nhap"
          className="mt-6 rounded-full bg-accent px-6 py-2 text-sm font-medium text-background"
        >
          Đăng nhập
        </Link>
      </PageTransition>
    )
  }

  const settings = settingsQuery.data

  return (
    <PageTransition className="mx-auto w-full max-w-lg px-4 py-6">
      <h1 className="text-2xl font-bold">Tài khoản</h1>
      <p className="mt-1 text-sm text-muted">{user.email ?? user.phone}</p>

      <div className="mt-6 flex gap-2">
        {(['profile', 'password', 'settings'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-sm ${
              tab === t ? 'bg-accent text-background' : 'bg-card text-muted ring-1 ring-border'
            }`}
          >
            {t === 'profile' ? 'Hồ sơ' : t === 'password' ? 'Mật khẩu' : 'Cài đặt'}
          </button>
        ))}
      </div>

      {message && <p className="mt-4 text-sm text-accent">{message}</p>}

      {tab === 'profile' && (
        <form
          onSubmit={profileForm.handleSubmit((d) => updateProfile.mutate(d))}
          className="mt-6 space-y-4"
        >
          <div>
            <label className="text-sm text-muted">Biệt danh</label>
            <input
              {...profileForm.register('nickname')}
              className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm text-muted">Giới thiệu</label>
            <textarea
              {...profileForm.register('bio')}
              rows={3}
              className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
            />
          </div>
          <button type="submit" className="rounded-lg bg-accent px-4 py-2 text-sm text-background">
            Lưu
          </button>
        </form>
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
          {(['currentPassword', 'newPassword', 'confirmPassword'] as const).map((field) => (
            <div key={field}>
              <label className="text-sm text-muted">
                {field === 'currentPassword'
                  ? 'Mật khẩu hiện tại'
                  : field === 'newPassword'
                    ? 'Mật khẩu mới'
                    : 'Xác nhận mật khẩu'}
              </label>
              <input
                {...passwordForm.register(field)}
                type="password"
                className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
              />
            </div>
          ))}
          <button type="submit" className="rounded-lg bg-accent px-4 py-2 text-sm text-background">
            Đổi mật khẩu
          </button>
        </form>
      )}

      {tab === 'settings' && (
        <div className="mt-6 space-y-4 text-sm">
          {settingsQuery.isLoading && <p className="text-muted">Đang tải...</p>}
          {settings && (
            <>
              <label className="flex items-center justify-between">
                Thông báo chương mới
                <input
                  type="checkbox"
                  className="accent-accent"
                  checked={settings.notifyNewChapter}
                  onChange={(e) =>
                    updateSettings.mutate({ notifyNewChapter: e.target.checked })
                  }
                />
              </label>
              <label className="flex items-center justify-between">
                Thông báo khuyến mãi
                <input
                  type="checkbox"
                  className="accent-accent"
                  checked={settings.notifyPromo}
                  onChange={(e) => updateSettings.mutate({ notifyPromo: e.target.checked })}
                />
              </label>
              <label className="flex items-center justify-between">
                Thông báo hệ thống
                <input
                  type="checkbox"
                  className="accent-accent"
                  checked={settings.notifySystem}
                  onChange={(e) => updateSettings.mutate({ notifySystem: e.target.checked })}
                />
              </label>
              <label className="flex items-center justify-between">
                Chỉ tải qua WiFi
                <input
                  type="checkbox"
                  className="accent-accent"
                  checked={settings.downloadWifiOnly}
                  onChange={(e) =>
                    updateSettings.mutate({ downloadWifiOnly: e.target.checked })
                  }
                />
              </label>
            </>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => logout()}
        className="mt-10 text-sm text-red-400 hover:underline"
      >
        Đăng xuất
      </button>
    </PageTransition>
  )
}
