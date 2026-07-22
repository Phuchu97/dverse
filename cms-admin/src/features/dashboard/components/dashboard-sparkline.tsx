import { useMemo } from 'react'
import type { AnalyticsDayPoint } from '@/lib/api/dashboard'

type Props = {
  points: AnalyticsDayPoint[]
  color?: string
  className?: string
}

export function DashboardSparkline({
  points,
  color = 'var(--chart-1)',
  className,
}: Props) {
  const path = useMemo(() => {
    if (!points.length) return ''
    const values = points.map((p) => p.value)
    const max = Math.max(...values, 1)
    const w = 64
    const h = 24
    const step = points.length > 1 ? w / (points.length - 1) : w

    return points
      .map((p, i) => {
        const x = i * step
        const y = h - (p.value / max) * (h - 2) - 1
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')
  }, [points])

  if (!path) return null

  return (
    <svg
      viewBox='0 0 64 24'
      className={className}
      aria-hidden
      preserveAspectRatio='none'
    >
      <path
        d={path}
        fill='none'
        stroke={color}
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
        vectorEffect='non-scaling-stroke'
      />
    </svg>
  )
}
