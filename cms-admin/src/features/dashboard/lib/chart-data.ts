import type { AnalyticsDayPoint, DashboardStats } from '@/lib/api/dashboard'

export const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const

/** High-contrast pair for dual-series charts (avoid chart-1 vs chart-2 teal-on-teal). */
export const CHART_PAIR = {
  a: 'var(--chart-1)',
  b: 'var(--chart-3)',
} as const

export const CHART_VIEWS = {
  chapter: CHART_PAIR.a,
  series: CHART_PAIR.b,
} as const

export const CHART_OUTPUT = {
  uploads: CHART_PAIR.b,
  approved: CHART_PAIR.a,
} as const

export function buildChapterPipeline(stats: DashboardStats) {
  const inPipeline = Math.max(
    0,
    stats.chapterCount - stats.publishedCount - stats.pendingCount
  )

  return [
    {
      labelKey: 'charts.pipeline.published',
      key: 'published',
      value: stats.publishedCount,
    },
    {
      labelKey: 'charts.pipeline.pendingReview',
      key: 'pending',
      value: stats.pendingCount,
    },
    {
      labelKey: 'charts.pipeline.inPipeline',
      key: 'pipeline',
      value: inPipeline,
    },
  ]
    .filter((item) => item.value > 0)
    .map((item, index) => ({
      ...item,
      fill: CHART_COLORS[index % CHART_COLORS.length],
    }))
}

export function buildContentVolume(stats: DashboardStats) {
  return [
    {
      labelKey: 'charts.volume.chapters',
      key: 'chapters',
      value: stats.chapterCount,
    },
    {
      labelKey: 'charts.volume.published',
      key: 'published',
      value: stats.publishedCount,
    },
    {
      labelKey: 'charts.volume.series',
      key: 'series',
      value: stats.seriesCount,
    },
    {
      labelKey: 'charts.volume.appUsers',
      key: 'appUsers',
      value: stats.appUserCount,
    },
    {
      labelKey: 'charts.volume.activeCps',
      key: 'activeCps',
      value: stats.cpCount,
    },
  ]
    .filter((item) => item.value > 0)
    .map((item, index) => ({
      ...item,
      fill: CHART_COLORS[index % CHART_COLORS.length],
    }))
}

export function publishRate(stats: DashboardStats) {
  if (!stats.chapterCount) return 0
  return Math.round((stats.publishedCount / stats.chapterCount) * 100)
}

export function formatCount(value: number) {
  return value.toLocaleString('vi-VN')
}

export function sumPoints(points: AnalyticsDayPoint[]) {
  return points.reduce((total, point) => total + point.value, 0)
}

/** Merge multiple day series into one row per date (avoids index misalignment). */
export function buildMergedChartData(
  basePoints: AnalyticsDayPoint[],
  seriesKeys: string[],
  seriesData: Record<string, AnalyticsDayPoint[]>
) {
  const byDate = new Map<string, Record<string, string | number>>()

  for (const point of basePoints) {
    byDate.set(point.date, {
      date: point.date,
      label: formatAxisDateLabel(point.date),
    })
  }

  for (const key of seriesKeys) {
    for (const point of seriesData[key] ?? []) {
      const row = byDate.get(point.date) ?? {
        date: point.date,
        label: formatAxisDateLabel(point.date),
      }
      row[key] = point.value
      byDate.set(point.date, row)
    }
  }

  return Array.from(byDate.values())
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map((row) => {
      for (const key of seriesKeys) {
        if (row[key] == null) row[key] = 0
      }
      return row
    })
}

export function formatAxisDateLabel(iso: string) {
  const [, month, day] = iso.split('-')
  if (!month || !day) return iso
  return `${day}/${month}`
}

export function chartYDomainMax(values: number[]) {
  const max = Math.max(...values, 0)
  if (max <= 5) return 5
  if (max <= 10) return 10
  return Math.ceil(max * 1.15)
}
