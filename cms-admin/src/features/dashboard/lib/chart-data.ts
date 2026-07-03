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
    { name: 'Published', value: stats.publishedCount, key: 'published' },
    { name: 'Pending review', value: stats.pendingCount, key: 'pending' },
    { name: 'In pipeline', value: inPipeline, key: 'pipeline' },
  ]
    .filter((item) => item.value > 0)
    .map((item, index) => ({
      ...item,
      fill: CHART_COLORS[index % CHART_COLORS.length],
    }))
}

export function buildContentVolume(stats: DashboardStats) {
  return [
    { name: 'Chapters', value: stats.chapterCount },
    { name: 'Published', value: stats.publishedCount },
    { name: 'Series', value: stats.seriesCount },
    { name: 'App users', value: stats.appUserCount },
    { name: 'Active CPs', value: stats.cpCount },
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
  return value.toLocaleString('en-US')
}
