import { cmsApi } from './client'
import type { Chapter } from './chapters'
import type { CPSummary } from './content-providers'

export type DashboardStats = {
  seriesCount: number
  chapterCount: number
  publishedCount: number
  pendingCount: number
  cpCount: number
  appUserCount: number
}

export const dashboardApi = {
  stats: () => cmsApi.get<DashboardStats>('/dashboard/stats'),
  pendingChapters: () => cmsApi.get<Chapter[]>('/dashboard/pending-chapters'),
  cpStats: (cpId: string) => cmsApi.get<CPSummary>(`/dashboard/cp/${cpId}/stats`),
}
