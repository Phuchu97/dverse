import { cmsApi } from './client'
import type { PaginatedListResponse } from './list-response'

export type BankAccountInfo = {
  bankName: string
  branch?: string
  accountNumber: string
  accountHolder: string
}

export type ContentProvider = {
  id: string
  name: string
  logoUrl?: string
  contactEmail?: string
  contactPhone?: string
  bankAccountInfo?: BankAccountInfo
  revenueSharePercent?: number
  contractFileUrl?: string
  contractExpireAt?: string
  status: string
  createdAt: string
}

export type CPSummary = {
  seriesCount: number
  chapterCount: number
  publishedCount: number
  pendingCount: number
  storageBytesEst?: number
}

export type CPStorageStats = {
  pageCount: number
  storageKb: number
}

export const contentProvidersApi = {
  list: (params?: {
    status?: string
    search?: string
    contactEmail?: string
    dateFrom?: string
    dateTo?: string
    page?: number
    perPage?: number
  }) =>
    cmsApi.get<PaginatedListResponse<ContentProvider>>('/content-providers', {
      params,
    }),
  get: (id: string) => cmsApi.get<ContentProvider>(`/content-providers/${id}`),
  summary: (id: string) =>
    cmsApi.get<CPSummary>(`/content-providers/${id}/summary`),
  storageStats: (id: string) =>
    cmsApi.get<CPStorageStats>(`/content-providers/${id}/storage-stats`),
  create: (data: Partial<ContentProvider>) =>
    cmsApi.post<ContentProvider>('/content-providers', data),
  update: (id: string, data: Partial<ContentProvider>) =>
    cmsApi.put<ContentProvider>(`/content-providers/${id}`, data),
  patchStatus: (id: string, status: string) =>
    cmsApi.patch(`/content-providers/${id}/status`, { status }),
  exportCsv: () =>
    cmsApi.get('/content-providers/export', { responseType: 'blob' }),
}
