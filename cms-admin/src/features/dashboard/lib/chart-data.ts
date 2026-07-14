import type { DashboardStats } from '@/lib/api/dashboard'

export const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const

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
