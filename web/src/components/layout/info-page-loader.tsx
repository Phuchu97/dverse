'use client'

import { useQuery } from '@tanstack/react-query'
import { EditorialPage } from '@/components/layout/editorial-page'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/skeleton'
import { appApi } from '@/lib/api/app'

type Props = {
  slug: string
  fallbackTitle: string
}

export function InfoPageLoader({ slug, fallbackTitle }: Props) {
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['info-page', slug],
    queryFn: () => appApi.getInfoPage(slug),
  })

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-12">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-12 w-full max-w-md" />
        <Skeleton className="mt-10 h-32 w-full" />
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="px-4 py-12">
        <ErrorState title="Không tải được trang" onRetry={() => refetch()} retrying={isRefetching} />
      </div>
    )
  }

  return (
    <EditorialPage
      eyebrow={data.eyebrow ?? ''}
      title={data.title || fallbackTitle}
      intro={data.intro}
      sections={data.sections ?? []}
    />
  )
}
