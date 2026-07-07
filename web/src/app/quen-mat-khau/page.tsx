'use client'

import Link from 'next/link'
import { ArrowLeft, KeyRound, Mail } from 'lucide-react'
import { AuthSplitShell } from '@/components/auth/auth-split-shell'

export default function ForgotPasswordPage() {
  return (
    <AuthSplitShell title="Quên mật khẩu" subtitle="Khôi phục quyền truy cập tài khoản">
      <div className="rounded-xl bg-foreground/[0.03] p-1.5 ring-1 ring-border/40">
        <div className="rounded-[calc(var(--radius-xl)-0.375rem)] bg-card/70 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 ring-1 ring-accent/15">
            <KeyRound className="h-5 w-5 text-accent" strokeWidth={1.5} aria-hidden />
          </span>
          <h2 className="mt-4 text-base font-semibold tracking-tight">
            Đặt lại mật khẩu qua email sắp ra mắt
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Trong lúc chờ, bạn có thể lấy lại quyền truy cập bằng một trong hai cách:
          </p>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.5} />
              <span className="text-muted">
                Gửi yêu cầu về{' '}
                <a href="mailto:hotro@dverse.vn" className="text-accent hover:underline">
                  hotro@dverse.vn
                </a>{' '}
                kèm email đăng ký — đội ngũ phản hồi trong 24 giờ.
              </span>
            </li>
            <li className="flex gap-2.5">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.5} />
              <span className="text-muted">
                Đăng nhập bằng Google/Facebook nếu tài khoản đã liên kết mạng xã hội.
              </span>
            </li>
          </ul>
        </div>
      </div>

      <Link
        href="/dang-nhap"
        className="mt-6 inline-flex items-center gap-1.5 text-sm text-accent transition-colors hover:text-accent-hover"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
        Quay lại đăng nhập
      </Link>
    </AuthSplitShell>
  )
}
