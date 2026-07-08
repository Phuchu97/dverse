'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { READER_SHELL } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { appApi } from '@/lib/api/app'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/skeleton'
import { btnPrimarySm } from '@/lib/button-styles'

const INPUT_CLASS =
  'mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition-shadow duration-300 focus:ring-2 focus:ring-accent/50'

export function ContactPageContent() {
  const [submitted, setSubmitted] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | undefined>()

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['contact'],
    queryFn: () => appApi.getContact(),
  })

  const mutation = useMutation({
    mutationFn: appApi.submitContact,
    onSuccess: (res) => {
      setSubmitted(true)
      setSuccessMessage(res.message)
    },
  })

  if (isLoading) {
    return (
      <PageTransition className={cn(READER_SHELL, 'py-12')}>
        <Skeleton className="h-8 w-32" />
        <Skeleton className="mt-4 h-12 w-64" />
        <Skeleton className="mt-10 h-64 w-full max-w-lg" />
      </PageTransition>
    )
  }

  if (isError || !data) {
    return (
      <div className={cn(READER_SHELL, 'py-12')}>
        <ErrorState title="Không tải được trang liên hệ" onRetry={() => refetch()} retrying={isRefetching} />
      </div>
    )
  }

  return (
    <PageTransition className={cn(READER_SHELL, 'py-12')}>
      <header className="border-b border-border/50 pb-8">
        {data.eyebrow && (
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">{data.eyebrow}</p>
        )}
        <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight">
          {data.title ?? 'Liên hệ hỗ trợ'}
        </h1>
        {data.intro && (
          <p className="mt-4 max-w-[65ch] text-[0.9375rem] leading-relaxed text-muted">{data.intro}</p>
        )}
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <aside className="space-y-4 text-sm text-muted">
          {data.supportEmail && (
            <div>
              <p className="font-medium text-foreground">Email</p>
              <a href={`mailto:${data.supportEmail}`} className="hover:text-accent">
                {data.supportEmail}
              </a>
            </div>
          )}
          {data.hotline && (
            <div>
              <p className="font-medium text-foreground">Hotline</p>
              <p>{data.hotline}</p>
            </div>
          )}
          {data.address && (
            <div>
              <p className="font-medium text-foreground">Địa chỉ</p>
              <p className="whitespace-pre-line">{data.address}</p>
            </div>
          )}
        </aside>

        {data.formEnabled ? (
          submitted ? (
            <div className="rounded-xl border border-border/50 bg-card/50 p-6 text-sm text-muted">
              {successMessage ?? 'Cảm ơn bạn đã gửi tin nhắn. Chúng tôi sẽ phản hồi sớm nhất có thể.'}
            </div>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                const fd = new FormData(e.currentTarget)
                mutation.mutate({
                  name: String(fd.get('name') ?? ''),
                  email: String(fd.get('email') ?? '') || undefined,
                  phone: String(fd.get('phone') ?? '') || undefined,
                  subject: String(fd.get('subject') ?? '') || undefined,
                  message: String(fd.get('message') ?? ''),
                })
              }}
            >
              {data.formIntro && <p className="text-sm text-muted">{data.formIntro}</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="text-sm font-medium">
                    Họ tên *
                  </label>
                  <input id="name" name="name" required className={INPUT_CLASS} />
                </div>
                <div>
                  <label htmlFor="email" className="text-sm font-medium">
                    Email
                  </label>
                  <input id="email" name="email" type="email" className={INPUT_CLASS} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="phone" className="text-sm font-medium">
                    Số điện thoại
                  </label>
                  <input id="phone" name="phone" className={INPUT_CLASS} />
                </div>
                <div>
                  <label htmlFor="subject" className="text-sm font-medium">
                    Chủ đề
                  </label>
                  <input id="subject" name="subject" className={INPUT_CLASS} />
                </div>
              </div>
              <div>
                <label htmlFor="message" className="text-sm font-medium">
                  Nội dung *
                </label>
                <textarea id="message" name="message" rows={5} required className={INPUT_CLASS} />
              </div>
              <button type="submit" disabled={mutation.isPending} className={btnPrimarySm}>
                {mutation.isPending ? 'Đang gửi…' : 'Gửi tin nhắn'}
              </button>
            </form>
          )
        ) : (
          <p className="text-sm text-muted">Biểu mẫu liên hệ hiện không khả dụng.</p>
        )}
      </div>
    </PageTransition>
  )
}
