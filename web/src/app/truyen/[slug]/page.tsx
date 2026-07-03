'use client'

import { use } from 'react'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell, Flag, Heart, MessageSquare, Star } from 'lucide-react'
import Link from 'next/link'
import { appApi } from '@/lib/api/app'
import { SeriesHero } from '@/components/series/series-card'
import { ChapterList } from '@/components/series/chapter-list'
import { GuestGateDialog, useGuestGate } from '@/components/auth/guest-gate'
import { ReportDialog } from '@/components/social/report-dialog'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { getLocalProgress } from '@/components/reader/chapter-control'
import { cn } from '@/lib/utils'

function isNewSeries(publishedAt?: string) {
  if (!publishedAt) return false
  const days = (Date.now() - new Date(publishedAt).getTime()) / 86_400_000
  return days < 7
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
  const [ratingToast, setRatingToast] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)

  const { data, isLoading, isError } = useQuery({
    queryKey: ['series', slug],
    queryFn: () => appApi.getSeries(slug),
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['series', slug] }),
  })

  const followMutation = useMutation({
    mutationFn: async () => {
      if (isFollowed) {
        await appApi.unfollowSeries(data!.id)
      } else {
        await appApi.followSeries(data!.id)
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['series', slug] }),
  })

  const ratingMutation = useMutation({
    mutationFn: (value: number) => appApi.upsertRating(data!.id, value),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['series', slug] })
      setRatingToast(true)
      setTimeout(() => setRatingToast(false), 2000)
    },
  })

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <p className="text-muted">Không tìm thấy truyện.</p>
        <Link href="/" className="text-accent hover:underline">
          Về trang chủ
        </Link>
      </div>
    )
  }

  const localProgress = getLocalProgress(data.id)
  const resumeChapterId =
    data.readingProgress?.chapterId ?? localProgress?.chapterId ?? data.chapters.at(-1)?.id

  return (
    <PageTransition className="mx-auto w-full max-w-4xl space-y-8 px-4 py-6">
      <SeriesHero series={data} />

      {isNewSeries(data.chapters.at(-1)?.publishedAt) && (
        <span className="inline-block rounded-full bg-accent/20 px-3 py-0.5 text-xs font-medium text-accent">
          Mới
        </span>
      )}

      <div className="flex flex-wrap gap-3">
        {resumeChapterId && (
          <Link
            href={`/chuong/${resumeChapterId}`}
            className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-background"
          >
            {data.readingProgress || localProgress ? 'Tiếp tục đọc' : 'Bắt đầu đọc'}
          </Link>
        )}
        <button
          type="button"
          onClick={() => requireAuth(() => favoriteMutation.mutate())}
          className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm transition-colors hover:border-accent/40"
        >
          <Heart className={cn('h-4 w-4', isFavorited && 'fill-accent text-accent')} />
          Yêu thích
        </button>
        <button
          type="button"
          onClick={() => requireAuth(() => followMutation.mutate())}
          className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm transition-colors hover:border-accent/40"
        >
          <Bell className={cn('h-4 w-4', isFollowed && 'text-accent')} />
          {isFollowed ? 'Đang theo dõi' : 'Theo dõi'}
        </button>
        <button
          type="button"
          onClick={() => requireAuth(() => setReportOpen(true))}
          className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-accent/40"
        >
          <Flag className="h-4 w-4" />
          Báo cáo
        </button>
      </div>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Star className="h-4 w-4 text-accent" />
          Đánh giá
          {data.averageRating != null && (
            <span className="text-sm font-normal text-muted">
              {data.averageRating.toFixed(1)} ({data.ratingCount ?? 0})
            </span>
          )}
        </h2>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() =>
                requireAuth(() => {
                  setRating(n)
                  ratingMutation.mutate(n)
                })
              }
              className={`text-xl ${(data.userRating ?? rating) >= n ? 'text-accent' : 'text-muted'}`}
            >
              ★
            </button>
          ))}
        </div>
        {ratingToast && (
          <p className="text-xs text-accent">Đã lưu đánh giá của bạn!</p>
        )}
      </section>

      <section id="chapters" className="space-y-3 scroll-mt-20">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <MessageSquare className="h-4 w-4" />
          Danh sách chương
        </h2>
        <ChapterList chapters={data.chapters} seriesSlug={slug} />
      </section>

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
