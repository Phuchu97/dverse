'use client'

import Link from 'next/link'
import { Bookmark, Flag, Heart, Loader2 } from 'lucide-react'
import { CoverImage } from '@/components/ui/cover-image'
import { resolveSeriesRating, StarRating } from '@/components/ui/star-rating'
import { btnOnDark, btnPrimaryPillSm, btnPrimarySm, btnSecondary } from '@/lib/button-styles'
import { overlayHeroDetail } from '@/lib/overlays'
import { seriesProgress, seriesProgressLabel } from '@/lib/progress'
import type { SeriesDetail } from '@/lib/api/types'
import {
  cn,
  formatAgeRating,
  formatDateVi,
  formatSeriesFormat,
  formatViewCount,
} from '@/lib/utils'
import { SeriesSynopsis } from '@/components/series/series-synopsis'

const STATUS_LABELS: Record<string, string> = {
  ongoing: 'Đang tiến hành',
  completed: 'Hoàn thành',
  hiatus: 'Tạm dừng',
  upcoming: 'Sắp ra',
}

function SidebarMetaBlock({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <div className="overflow-hidden rounded-lg ring-1 ring-border/45">
      {rows.map((row, index) => (
        <div
          key={row.label}
          className={cn(
            'grid min-h-11 grid-cols-[4.75rem_1fr] items-center',
            index > 0 && 'border-t border-border/40'
          )}
        >
          <span className="flex h-full items-center bg-foreground/[0.04] px-2.5 text-[11px] font-medium leading-none text-muted">
            {row.label}
          </span>
          <span className="px-2.5 text-xs font-medium leading-snug">{row.value}</span>
        </div>
      ))}
    </div>
  )
}

function MetaItem({
  label,
  value,
  accent,
}: {
  label: string
  value: string
  accent?: boolean
}) {
  return (
    <div className="min-w-0 border-b border-border/30 py-2.5 sm:py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd
        className={cn(
          'mt-0.5 text-sm font-medium leading-snug',
          accent && value !== '—' && 'text-accent'
        )}
      >
        {value}
      </dd>
    </div>
  )
}

type SeriesDetailHeaderProps = {
  series: SeriesDetail
  isFavorited: boolean
  isFollowed: boolean
  onFavorite: () => void
  onFollow: () => void
  onReport: () => void
  favoritePending?: boolean
  followPending?: boolean
  resumeChapterId?: string
  hasReadingProgress?: boolean
}

export function SeriesDetailHeader({
  series,
  isFavorited,
  isFollowed,
  onFavorite,
  onFollow,
  onReport,
  favoritePending,
  followPending,
  resumeChapterId,
  hasReadingProgress,
}: SeriesDetailHeaderProps) {
  const firstChapter = series.chapters[0]
  const latestChapter = series.chapters.at(-1)
  const latestPublishedAt = latestChapter?.publishedAt ?? series.updatedAt
  const rating = resolveSeriesRating(series)
  const followCount = series.followCount ?? 0

  // % hoàn thành cả bộ — dẫn bằng số chương vì số đó chỉ tăng, còn % có thể
  // tụt khi truyện ra chương mới.
  const prog = seriesProgress(series.seriesProgress)

  const metaItems = [
    { label: 'Tác giả', value: series.author?.trim() || '—' },
    { label: 'Cập nhật', value: formatDateVi(latestPublishedAt) },
    { label: 'Tổng số chương', value: String(series.chapters.length) },
    ...(prog.hasData && prog.total > 0
      ? [{ label: 'Đã đọc', value: seriesProgressLabel(prog), accent: true }]
      : []),
    { label: 'Tên khác', value: series.titleEn?.trim() || '—' },
    {
      label: 'Lượt xem',
      value: `${formatViewCount(series.viewCount ?? 0)} lượt xem`,
    },
    {
      label: 'Nhóm dịch',
      value: series.contentProviderName?.trim() || '—',
      accent: true,
    },
    { label: 'Ngày tạo', value: formatDateVi(series.createdAt) },
    { label: 'Độ tuổi', value: formatAgeRating(series.ageRating) },
  ]

  return (
    <div className="rounded-2xl bg-foreground/[0.03] p-1.5 ring-1 ring-border/40">
      <div className="relative overflow-hidden rounded-[calc(var(--radius-2xl)-0.375rem)] bg-card/78 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] ring-1 ring-border/30">
        {series.bannerUrl && (
          <div className="absolute inset-0">
            <CoverImage
              src={series.bannerUrl}
              alt=""
              fill
              className="object-cover opacity-25 blur-sm"
            />
            <div className={cn('absolute inset-0', overlayHeroDetail)} />
          </div>
        )}

        <div className="relative grid gap-8 p-5 sm:p-6 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
          {/* Cột trái — cover + theo dõi + rating */}
          <aside className="mx-auto w-full max-w-48 space-y-3.5 lg:mx-0">
            <div className="relative mx-auto aspect-[3/4] w-full overflow-hidden rounded-lg shadow-lift ring-1 ring-border/40">
              <CoverImage
                src={series.thumbnailUrl}
                alt={series.titleVn}
                fill
                sizes="176px"
                className="object-cover"
                priority
              />
            </div>

            <button
              type="button"
              disabled={followPending}
              onClick={onFollow}
              className={cn(
                'flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] disabled:opacity-60',
                isFollowed
                  ? 'bg-foreground/[0.06] text-foreground ring-1 ring-border/50'
                  : 'bg-warm text-white hover:bg-warm-hover'
              )}
            >
              {followPending ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
              ) : (
                <Bookmark
                  className={cn('h-4 w-4', isFollowed && 'fill-current')}
                  strokeWidth={1.75}
                />
              )}
              {isFollowed ? 'Đang theo dõi' : 'Theo dõi'}
            </button>

            <p className="text-center text-xs leading-relaxed text-muted">
              Đã theo dõi bởi{' '}
              <span className="font-mono tabular-nums text-foreground/80">
                {formatViewCount(followCount)}
              </span>{' '}
              người
            </p>

            <div className="flex justify-center py-1">
              <StarRating
                rating={rating}
                ratingCount={series.ratingCount}
                size="lg"
                className="gap-1.5"
                valueClassName="text-foreground/75"
              />
            </div>

            <SidebarMetaBlock
              rows={[
                {
                  label: 'Trạng thái',
                  value: STATUS_LABELS[series.status] ?? series.status,
                },
                { label: 'Loại', value: formatSeriesFormat(series.format) },
              ]}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={favoritePending}
                onClick={onFavorite}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-xs font-medium transition-colors hover:border-accent/40 disabled:opacity-60"
              >
                {favoritePending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                ) : (
                  <Heart
                    className={cn('h-3.5 w-3.5', isFavorited && 'fill-accent text-accent')}
                    strokeWidth={1.5}
                  />
                )}
                Yêu thích
              </button>
              <button
                type="button"
                onClick={onReport}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-xs font-medium text-muted transition-colors hover:border-accent/40"
              >
                <Flag className="h-3.5 w-3.5" strokeWidth={1.5} />
                Báo cáo
              </button>
            </div>
          </aside>

          {/* Cột phải — thông tin chi tiết */}
          <div className="min-w-0">
            <h1 className="text-balance text-2xl font-bold tracking-tight sm:text-3xl">
              {series.titleVn}
            </h1>

            {series.synopsisVn && (
              <div className="mt-4">
                <SeriesSynopsis text={series.synopsisVn} />
              </div>
            )}

            <dl className="mt-6 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              {metaItems.map((item) => (
                <MetaItem
                  key={item.label}
                  label={item.label}
                  value={item.value}
                  accent={'accent' in item && item.accent}
                />
              ))}
            </dl>

            {series.genres && series.genres.length > 0 && (
              <div className="mt-6">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
                  Thể loại
                </p>
                <div className="flex flex-wrap gap-2">
                  {series.genres.map((genre) => (
                    <Link
                      key={genre.id}
                      href={`/tim-kiem?genreId=${encodeURIComponent(genre.id)}`}
                      className="rounded-full bg-foreground/[0.04] px-3 py-1 text-xs ring-1 ring-border/45 transition-colors hover:bg-accent-muted hover:text-accent"
                    >
                      {genre.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
              {series.chapters.length > 0 && firstChapter && latestChapter && (
                <>
                  <Link href={`/chuong/${firstChapter.id}`} className={cn(btnOnDark, btnPrimaryPillSm)}>
                    Đọc từ đầu
                  </Link>
                  <Link
                    href={`/chuong/${latestChapter.id}`}
                    className={cn(btnSecondary, 'rounded-full px-4 py-2 text-sm')}
                  >
                    Đọc mới nhất
                  </Link>
                </>
              )}
              {resumeChapterId && (
                <Link href={`/chuong/${resumeChapterId}`} className={btnPrimarySm}>
                  {hasReadingProgress ? 'Tiếp tục đọc' : 'Bắt đầu đọc'}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
