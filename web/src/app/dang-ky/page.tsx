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
  nickname: z.string().min(2, 'Biệt danh tối thiểu 2 ký tự').optional(),
})

type FormData = z.infer<typeof schema>

export default function RegisterPage() {
  const router = useRouter()
  const registerUser = useAuthStore((s) => s.register)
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
      await registerUser(data.email, data.password, data.nickname)
      router.push('/')
    } catch {
      setError('Không thể tạo tài khoản. Email có thể đã được sử dụng.')
    }
  }

  const handleGoogle = async () => {
    setOauthLoading(true)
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
    <AuthSplitShell title="Đăng ký" subtitle="Tạo tài khoản DVERSE miễn phí">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="text-sm text-muted">Biệt danh</label>
          <input
            {...register('nickname')}
            className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-accent"
          />
          {errors.nickname && (
            <p className="mt-1 text-xs text-red-400">{errors.nickname.message}</p>
          )}
        </div>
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
          <label className="text-sm text-muted">Mật khẩu</label>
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
          {isSubmitting ? 'Đang tạo...' : 'Đăng ký'}
        </button>
      </form>

      <AuthDivider />
      <SocialLoginButtons
        onGoogle={handleGoogle}
        onFacebook={handleFacebook}
        disabled={oauthLoading || isSubmitting}
      />

      <p className="mt-6 text-center text-sm text-muted">
        Đã có tài khoản?{' '}
        <Link href="/dang-nhap" className="text-accent hover:underline">
          Đăng nhập
        </Link>
      </p>
    </AuthSplitShell>
  )
}
