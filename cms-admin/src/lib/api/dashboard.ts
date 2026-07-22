import type { Chapter } from './chapters'
import { cmsApi } from './client'
import type { CPSummary } from './content-providers'

export type AnalyticsDayPoint = {
  date: string
  value: number
}

export type AnalyticsQuery = {
  days?: number
  format?: string
  genreId?: string
  limit?: number
}

export type AnalyticsKpiMetric = {
  value: number
  delta?: number | null
  sparkline: AnalyticsDayPoint[]
}

export type AnalyticsKpiSummary = {
  totalReads: AnalyticsKpiMetric
  publishedChapters: AnalyticsKpiMetric
  pendingReview: AnalyticsKpiMetric
  activeUsers: AnalyticsKpiMetric
}

export type AnalyticsViewsTrend = {
  series: AnalyticsDayPoint[]
  chapter: AnalyticsDayPoint[]
}

export type AnalyticsOutputTrend = {
  uploads: AnalyticsDayPoint[]
  approved: AnalyticsDayPoint[]
}

export type AnalyticsCompletionRate = {
  completed: number
  incomplete: number
  completedPct: number
  incompletePct: number
}

export type AnalyticsUserMetricBlock = {
  current: number
  points: AnalyticsDayPoint[]
}

export type AnalyticsUserSummary = {
  dau: AnalyticsUserMetricBlock
  mau: AnalyticsUserMetricBlock
}

export type AnalyticsTopSeriesItem = {
  seriesId: string
  title: string
  author?: string
  thumbnailUrl?: string
  genreName?: string
  readCount: number
  completionRate: number
}

export type AnalyticsTopSeries = {
  items: AnalyticsTopSeriesItem[]
}

/** @deprecated use AnalyticsKpiSummary via kpi() */
export type DashboardStats = {
  seriesCount: number
  chapterCount: number
  publishedCount: number
  pendingCount: number
  cpCount: number
  appUserCount: number
}

export const dashboardApi = {
  kpi: (params?: AnalyticsQuery) =>
    cmsApi.get<AnalyticsKpiSummary>('/dashboard/analytics/kpi', { params }),
  stats: () => cmsApi.get<DashboardStats>('/dashboard/stats'),
  pendingChapters: () => cmsApi.get<Chapter[]>('/dashboard/pending-chapters'),
  cpStats: (cpId: string) =>
    cmsApi.get<CPSummary>(`/dashboard/cp/${cpId}/stats`),
  viewsTrend: (params?: AnalyticsQuery) =>
    cmsApi.get<AnalyticsViewsTrend>('/dashboard/analytics/views-trend', {
      params,
    }),
  outputTrend: (params?: AnalyticsQuery) =>
    cmsApi.get<AnalyticsOutputTrend>('/dashboard/analytics/output-trend', {
      params,
    }),
  completionRate: (params?: AnalyticsQuery) =>
    cmsApi.get<AnalyticsCompletionRate>(
      '/dashboard/analytics/completion-rate',
      { params }
    ),
  userSummary: () =>
    cmsApi.get<AnalyticsUserSummary>('/dashboard/analytics/dau-trend'),
  topSeries: (params?: AnalyticsQuery) =>
    cmsApi.get<AnalyticsTopSeries>('/dashboard/analytics/top-series', {
      params,
    }),
}
