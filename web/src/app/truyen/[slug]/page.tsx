'use client'

import { use, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { List, MessageSquare, Star } from 'lucide-react'
import { notFound } from 'next/navigation'
import { appApi } from '@/lib/api/app'
import { SeriesDetailHeader } from '@/components/series/series-detail-header'
import { ChapterList } from '@/components/series/chapter-list'
import { CommentThread } from '@/components/social/comment-thread'
import { GuestGateDialog, useGuestGate } from '@/components/auth/guest-gate'
import { ReportDialog } from '@/components/social/report-dialog'
import { Skeleton, SeriesHeroSkeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/error-state'
import { toast } from '@/components/ui/toast'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { CONTENT_SHELL } from '@/lib/layout'
import { getLocalProgress } from '@/lib/reader'
import { cn } from '@/lib/utils'

function isNotFoundError(err: unknown) {
  return (err as { response?: { status?: number } })?.response?.status === 404
}

export default function SeriesDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = use(params)
  const queryClient = useQueryClient()
  const { open, setOpen, requireAuth } = useGuestGate()
  const [rating, setRating] = useState(0)
  const [reportOpen, setReportOpen] = useState(false)

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['series', slug],
    queryFn: () => appApi.getSeries(slug),
    retry: (count, err) => !isNotFoundError(err) && count < 1,
  })

  const isFavorited = data?.isFavorited ?? data?.isFavorite
  const isFollowed = data?.isFollowed ?? false

  const favoriteMutation = useMutation({
    mutationFn: async () => {
      if (isFavorited) {
        await appApi.removeFavorite(data!.id)
      } else {
        await appApi.addFavorite(data!.id)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['series', slug] })
      toast.success(isFavorited ? 'Đã bỏ yêu thích' : 'Đã thêm vào yêu thích')
    },
    onError: () => toast.error('Không thể cập nhật yêu thích. Thử lại sau.'),
  })

  const followMutation = useMutation({
    mutationFn: async () => {
      if (isFollowed) {
        await appApi.unfollowSeries(data!.id)
      } else {
        await appApi.followSeries(data!.id)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['series', slug] })
      toast.success(isFollowed ? 'Đã bỏ theo dõi' : 'Đang theo dõi truyện')
    },
    onError: () => toast.error('Không thể cập nhật theo dõi. Thử lại sau.'),
  })

  const ratingMutation = useMutation({
    mutationFn: (value: number) => appApi.upsertRating(data!.id, value),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['series', slug] })
      toast.success('Đã lưu đánh giá của bạn')
    },
    onError: () => toast.error('Không thể lưu đánh giá. Thử lại sau.'),
  })

  if (isLoading) {
    return (
      <div className={cn(CONTENT_SHELL, 'space-y-8 py-6')}>
        <SeriesHeroSkeleton />
        <div className="space-y-3">
          <Skeleton className="h-6 w-40" />
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      </div>
    )
  }

  if (isError && isNotFoundError(error)) {
    notFound()
  }

  if (isError || !data) {
    return (
      <div className={cn(CONTENT_SHELL, 'flex flex-1 items-center py-16')}>
        <ErrorState
          title="Không tải được truyện"
          onRetry={() => refetch()}
          retrying={isRefetching}
          className="w-full"
        />
      </div>
    )
  }

  const localProgress = getLocalProgress(data.id)
  const resumeChapterId =
    data.readingProgress?.chapterId ?? localProgress?.chapterId ?? undefined
  const hasReadingProgress = Boolean(data.readingProgress || localProgress)

  return (
    <PageTransition className={cn(CONTENT_SHELL, 'space-y-8 py-6')}>
      <SeriesDetailHeader
        series={data}
        isFavorited={Boolean(isFavorited)}
        isFollowed={isFollowed}
        onFavorite={() => requireAuth(() => favoriteMutation.mutate())}
        onFollow={() => requireAuth(() => followMutation.mutate())}
        onReport={() => requireAuth(() => setReportOpen(true))}
        favoritePending={favoriteMutation.isPending}
        followPending={followMutation.isPending}
        resumeChapterId={resumeChapterId}
        hasReadingProgress={hasReadingProgress}
      />

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Star className="h-4 w-4 text-accent" strokeWidth={1.5} />
          Đánh giá
          {data.averageRating != null && (
            <span className="font-mono text-sm font-normal tabular-nums text-muted">
              {data.averageRating.toFixed(1)} ({data.ratingCount ?? 0})
            </span>
          )}
        </h2>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              disabled={ratingMutation.isPending}
              aria-label={`Đánh giá ${n} sao`}
              onClick={() =>
                requireAuth(() => {
                  setRating(n)
                  ratingMutation.mutate(n)
                })
              }
              className={cn(
                'text-xl transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-90 disabled:opacity-60',
                (data.userRating ?? rating) >= n ? 'text-accent' : 'text-muted hover:text-accent/60'
              )}
            >
              ★
            </button>
          ))}
        </div>
      </section>

      <section id="chapters" className="scroll-mt-20 space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <List className="h-4 w-4" strokeWidth={1.5} />
          Danh sách chương
        </h2>
        <ChapterList
          chapters={data.chapters}
          seriesSlug={slug}
          currentChapterId={resumeChapterId}
        />
      </section>

      {data.commentEnabled !== false && (
        <section id="comments" className="scroll-mt-20 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <MessageSquare className="h-4 w-4" strokeWidth={1.5} />
            Bình luận
          </h2>
          <CommentThread
            target={{ scope: 'series', id: data.id }}
            emptyDescription="Hãy là người đầu tiên chia sẻ cảm nhận về truyện này."
          />
        </section>
      )}

      <GuestGateDialog open={open} onClose={() => setOpen(false)} />
      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        entityType="series"
        entityId={data.id}
      />
    </PageTransition>
  )
}
