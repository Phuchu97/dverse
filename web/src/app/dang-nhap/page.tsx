'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAuthStore } from '@/stores/auth-store'
import {
  AuthDivider,
  AuthSplitShell,
  SocialLoginButtons,
} from '@/components/auth/auth-split-shell'
import { useOAuthLogin } from '@/components/auth/oauth-provider'

const schema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
})

type FormData = z.infer<typeof schema>

export default function LoginPage() {
  const router = useRouter()
  const login = useAuthStore((s) => s.login)
  const oauthGoogle = useAuthStore((s) => s.oauthGoogle)
  const oauthFacebook = useAuthStore((s) => s.oauthFacebook)
  const { loginGoogle, loginFacebook } = useOAuthLogin()
  const [error, setError] = useState('')
  const [oauthLoading, setOauthLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    setError('')
    try {
      await login(data.email, data.password)
      router.push('/')
    } catch {
      setError('Email hoặc mật khẩu không đúng')
    }
  }

  const handleGoogle = async () => {
    setOauthLoading(true)
    setError('')
    try {
      const token = await loginGoogle()
      await oauthGoogle(token)
      router.push('/')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Đăng nhập Google thất bại')
    } finally {
      setOauthLoading(false)
    }
  }

  const handleFacebook = async () => {
    setOauthLoading(true)
    setError('')
    try {
      const token = await loginFacebook()
      await oauthFacebook(token)
      router.push('/')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Đăng nhập Facebook thất bại')
    } finally {
      setOauthLoading(false)
    }
  }

  return (
    <AuthSplitShell title="Đăng nhập" subtitle="Chào mừng trở lại DVERSE">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="text-sm text-muted">Email</label>
          <input
            {...register('email')}
            type="email"
            className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-accent"
          />
          {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="text-sm text-muted">Mật khẩu</label>
            <Link href="/quen-mat-khau" className="text-xs text-accent hover:underline">
              Quên mật khẩu?
            </Link>
          </div>
          <input
            {...register('password')}
            type="password"
            className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-accent"
          />
          {errors.password && (
            <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
          )}
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={isSubmitting || oauthLoading}
          className="w-full rounded-lg bg-accent py-2.5 text-sm font-medium text-background disabled:opacity-50"
        >
          {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
      </form>

      <AuthDivider />
      <SocialLoginButtons
        onGoogle={handleGoogle}
        onFacebook={handleFacebook}
        disabled={oauthLoading || isSubmitting}
      />

      <p className="mt-6 text-center text-sm text-muted">
        Chưa có tài khoản?{' '}
        <Link href="/dang-ky" className="text-accent hover:underline">
          Đăng ký
        </Link>
      </p>
      <p className="mt-3 text-center text-xs text-muted">
        <Link href="/" className="hover:text-accent">
          Đọc thử không cần đăng ký →
        </Link>
      </p>
    </AuthSplitShell>
  )
}
