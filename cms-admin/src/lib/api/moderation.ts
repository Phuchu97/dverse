import { cmsApi } from './client'

export type ReportItem = {
  id: string
  userId: string
  entityType: 'comment' | 'series' | 'chapter' | string
  entityId: string
  reason: string
  details?: string
  status: 'pending' | 'confirmed' | 'dismissed' | string
  reviewedBy?: string
  reviewedAt?: string
  adminNotes?: string
  createdAt: string
  reporterName?: string
  reporterEmail?: string
  entityLabel?: string
}

export type ForbiddenWord = {
  id: string
  word: string
  isActive: boolean
  createdAt: string
  updatedAt?: string
}

export const moderationApi = {
  listReports: (params?: {
    search?: string
    status?: string
    entityType?: string
    page?: number
    perPage?: number
  }) => cmsApi.get('/reports', { params }).then((r) => r.data),

  getReport: (id: string) => cmsApi.get(`/reports/${id}`).then((r) => r.data),

  patchReport: (id: string, data: { status: string; adminNotes?: string }) =>
    cmsApi.patch(`/reports/${id}`, data).then((r) => r.data),

  listForbiddenWords: (params?: {
    search?: string
    active?: boolean
    page?: number
    perPage?: number
  }) => cmsApi.get('/forbidden-words', { params }).then((r) => r.data),

  createForbiddenWord: (data: { word: string; isActive?: boolean }) =>
    cmsApi.post('/forbidden-words', data).then((r) => r.data),

  updateForbiddenWord: (
    id: string,
    data: { word: string; isActive?: boolean }
  ) => cmsApi.put(`/forbidden-words/${id}`, data).then((r) => r.data),

  deleteForbiddenWord: (id: string) =>
    cmsApi.delete(`/forbidden-words/${id}`).then((r) => r.data),

  importForbiddenWords: (data: { words: string[] }) =>
    cmsApi.post('/forbidden-words/import', data).then((r) => r.data),

  importForbiddenWordsFile: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return cmsApi
      .post('/forbidden-words/import', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data)
  },
}
