'use client'

import Link from 'next/link'
import { AuthSplitShell } from '@/components/auth/auth-split-shell'

export default function ForgotPasswordPage() {
  return (
    <AuthSplitShell title="Quên mật khẩu" subtitle="Khôi phục quyền truy cập tài khoản">
      <div className="rounded-lg border border-border bg-card/50 p-5 text-center">
        <p className="text-sm text-muted">
          Tính năng đặt lại mật khẩu qua OTP/email đang được phát triển.
        </p>
        <p className="mt-2 text-xs text-muted">
          Vui lòng liên hệ hỗ trợ hoặc đăng nhập bằng Google/Facebook nếu đã liên kết.
        </p>
      </div>
      <Link
        href="/dang-nhap"
        className="mt-6 block text-center text-sm text-accent hover:underline"
      >
        ← Quay lại đăng nhập
      </Link>
    </AuthSplitShell>
  )
}
