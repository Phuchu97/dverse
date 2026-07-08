'use client'

import { useQuery } from '@tanstack/react-query'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { READER_SHELL } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { appApi } from '@/lib/api/app'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/skeleton'

export function FaqPageContent() {
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['faq'],
    queryFn: () => appApi.listFaq(),
  })

  if (isLoading) {
    return (
      <PageTransition className={cn(READER_SHELL, 'py-12')}>
        <Skeleton className="h-8 w-32" />
        <Skeleton className="mt-4 h-12 w-64" />
        <div className="mt-10 space-y-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      </PageTransition>
    )
  }

  if (isError) {
    return (
      <div className={cn(READER_SHELL, 'py-12')}>
        <ErrorState title="Không tải được FAQ" onRetry={() => refetch()} retrying={isRefetching} />
      </div>
    )
  }

  const items = data ?? []

  return (
    <PageTransition className={cn(READER_SHELL, 'py-12')}>
      <header className="border-b border-border/50 pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">Hỗ trợ</p>
        <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight">Câu hỏi thường gặp</h1>
      </header>

      <dl className="mt-10 divide-y divide-border/50">
        {items.map((item) => (
          <div key={item.id} className="py-6 first:pt-0">
            <dt className="text-base font-semibold tracking-tight">{item.question}</dt>
            <dd className="mt-2 max-w-[65ch] text-[0.9375rem] leading-relaxed text-muted">
              {item.answer}
            </dd>
          </div>
        ))}
      </dl>
    </PageTransition>
  )
}
