import type { Chapter } from './chapters'
import { cmsApi } from './client'
import type { CPSummary } from './content-providers'

export type DashboardStats = {
  seriesCount: number
  chapterCount: number
  publishedCount: number
  pendingCount: number
  cpCount: number
  appUserCount: number
}

export type AnalyticsDayPoint = {
  date: string
  value: number
}

export type AnalyticsViewsTrend = {
  series: AnalyticsDayPoint[]
  chapter: AnalyticsDayPoint[]
}

export type AnalyticsOutputTrend = {
  uploads: AnalyticsDayPoint[]
  approved: AnalyticsDayPoint[]
}

export type AnalyticsDAUTrend = {
  points: AnalyticsDayPoint[]
}

export type AnalyticsQuery = {
  days?: number
  format?: string
  genreId?: string
}

export const dashboardApi = {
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
  dauTrend: (params?: Pick<AnalyticsQuery, 'days'>) =>
    cmsApi.get<AnalyticsDAUTrend>('/dashboard/analytics/dau-trend', {
      params,
    }),
}
