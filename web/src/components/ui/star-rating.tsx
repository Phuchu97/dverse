import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

type StarRatingProps = {
  rating: number
  /** Số lượt vote — 0 thì coi là chưa đánh giá */
  ratingCount?: number
  /** Hiện số điểm bên cạnh sao */
  showValue?: boolean
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
  valueClassName?: string
}

const SIZE = {
  xs: 'h-2.5 w-2.5',
  sm: 'h-3 w-3',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
} as const

const STAR_GAP = {
  xs: 'gap-px',
  sm: 'gap-px',
  md: 'gap-0.5',
  lg: 'gap-1',
} as const

const VALUE_SIZE = {
  xs: 'text-[10px]',
  sm: 'text-[11px]',
  md: 'text-xs',
  lg: 'text-sm',
} as const

function formatRatingValue(rating: number, unrated: boolean): string {
  if (unrated || rating === 0) return '0'
  return rating.toFixed(1)
}

export function StarRating({
  rating,
  ratingCount,
  showValue = true,
  size = 'xs',
  className,
  valueClassName,
}: StarRatingProps) {
  const clamped = Math.min(5, Math.max(0, rating))
  const unrated = ratingCount != null ? ratingCount === 0 : clamped === 0
  const fullStars = unrated ? 5 : Math.min(5, Math.max(0, Math.round(clamped)))
  const displayValue = formatRatingValue(clamped, unrated)

  return (
    <span
      className={cn('inline-flex items-center gap-1', className)}
      aria-label={unrated ? 'Chưa có đánh giá' : `${displayValue} / 5 sao`}
    >
      <span className={cn('inline-flex items-center', STAR_GAP[size])} aria-hidden>
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={cn(
              SIZE[size],
              i < fullStars ? 'fill-star text-star' : 'fill-transparent text-star-muted'
            )}
            strokeWidth={1.5}
          />
        ))}
      </span>
      {showValue && (
        <span
          className={cn(
            'font-mono tabular-nums text-muted',
            VALUE_SIZE[size],
            valueClassName
          )}
        >
          {displayValue}
        </span>
      )}
    </span>
  )
}

export function resolveSeriesRating(series: {
  averageRating?: number
  systemRating?: number
  ratingCount?: number
}): number {
  if (series.averageRating != null) {
    return Math.min(5, Math.max(0, series.averageRating))
  }
  if (series.systemRating != null) {
    return Math.min(5, Math.max(0, series.systemRating))
  }
  return 0
}
