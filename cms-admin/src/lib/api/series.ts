import { cmsApi } from './client'

export type Series = {
  id: string
  contentProviderId: string
  titleVn: string
  titleEn?: string
  slug: string
  author?: string
  artist?: string
  publisher?: string
  synopsisVn?: string
  synopsisEn?: string
  thumbnailUrl?: string
  bannerUrl?: string
  status: string
  type: string
  format: string
  ageRating?: string
  contentWarning?: string[]
  genreIds?: string[]
  tropeIds?: string[]
  moodIds?: string[]
  systemRating?: number
  adminRating?: number
  isArchived?: boolean
  commentEnabled?: boolean
  seoSlug?: string
  seoMetaDescription?: string
  licenseStartAt?: string
  licenseEndAt?: string
  licenseOwner?: string
  firstChapterPublishedAt?: string
  createdAt: string
}

export type SeriesListResponse = {
  items: Series[]
  total: number
}

export type SeriesSummary = {
  chapterCount: number
  publishedCount: number
  pageCount: number
  storageKb: number
}

export type AuditLog = {
  id: string
  entityType: string
  entityId: string
  action: string
  actorId?: string
  createdAt: string
}

export type SeriesListFilter = {
  cpId?: string
  status?: string
  search?: string
  genreId?: string
  genreIds?: string[]
  tropeIds?: string[]
  moodIds?: string[]
  format?: string
  dateFrom?: string
  dateTo?: string
  isArchived?: boolean
  sort?: string
  page?: number
  perPage?: number
}

export const seriesApi = {
  list: (filter: SeriesListFilter) =>
    cmsApi.post<SeriesListResponse>('/series/list', filter),
  get: (id: string) => cmsApi.get<Series>(`/series/${id}`),
  create: (data: Partial<Series>) => cmsApi.post<Series>('/series', data),
  update: (id: string, data: Partial<Series>) =>
    cmsApi.put<Series>(`/series/${id}`, data),
  patch: (id: string, data: Record<string, unknown>) =>
    cmsApi.patch<Series>(`/series/${id}`, data),
  delete: (id: string) => cmsApi.delete(`/series/${id}`),
  archive: (id: string) => cmsApi.patch(`/series/${id}/archive`),
  unarchive: (id: string) => cmsApi.patch(`/series/${id}/unarchive`),
  duplicate: (id: string) => cmsApi.post<Series>(`/series/${id}/duplicate`),
  auditLogs: (id: string) => cmsApi.get<AuditLog[]>(`/series/${id}/audit-logs`),
  summary: (id: string) => cmsApi.get<SeriesSummary>(`/series/${id}/summary`),
  storageStats: (id: string) =>
    cmsApi.get<{ pageCount: number; storageKb: number }>(
      `/series/${id}/storage-stats`
    ),
  getRelated: (id: string) => cmsApi.get<Series[]>(`/series/${id}/related`),
  putRelated: (id: string, relatedIds: string[]) =>
    cmsApi.put<Series[]>(`/series/${id}/related`, { relatedIds }),
  exportCsv: () => cmsApi.get('/series/export', { responseType: 'blob' }),
  exportCsvFiltered: (filter: SeriesListFilter) =>
    cmsApi.post('/series/export', filter, { responseType: 'blob' }),
}
