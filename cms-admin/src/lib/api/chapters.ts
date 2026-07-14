import { cmsApi } from './client'
import type { PaginatedListResponse } from './list-response'

export type ChapterPage = {
  id: string
  chapterId: string
  pageNumber: number
  imageUrl: string
  width?: number
  height?: number
  fileSizeKb?: number
}

export type Chapter = {
  id: string
  seriesId: string
  titleVn?: string
  titleEn?: string
  chapterNumber: number
  volumeNumber?: number
  format: string
  status: string
  unlockType: string
  coinPrice?: number
  wffDays?: number
  previewPagesCount?: number
  previewPercent?: number
  specialTag?: string
  thumbnailUrl?: string
  pages?: ChapterPage[]
  publishedAt?: string
  scheduledAt?: string
  createdAt: string
}

export type ChapterListResponse = { items: Chapter[]; total: number }

export type PreviewResult = {
  chapter: Chapter
  pages?: ChapterPage[]
  textPreview?: string
  fileMeta?: { fileUrl: string; fileType: string; fileSizeKb?: number }
  limited: boolean
}

export type ApprovalLog = {
  id: string
  chapterId: string
  action: string
  reason?: string
  actorId?: string
  createdAt: string
}

export type ChapterVersion = {
  id: string
  chapterId: string
  versionNo: number
  editedBy?: string
  createdAt: string
}

export const chaptersApi = {
  list: (filter: {
    seriesId?: string
    cpId?: string
    statuses?: string[]
    format?: string
    search?: string
    dateFrom?: string
    dateTo?: string
    page?: number
    perPage?: number
  }) => cmsApi.post<ChapterListResponse>('/chapters/list', filter),
  listBySeries: (
    seriesId: string,
    params?: { page?: number; perPage?: number }
  ) =>
    cmsApi.get<PaginatedListResponse<Chapter>>(`/series/${seriesId}/chapters`, {
      params,
    }),
  reorderInSeries: (seriesId: string, chapterIds: string[]) =>
    cmsApi.put(`/series/${seriesId}/chapters/reorder`, { chapterIds }),
  bulkPublish: (
    seriesId: string,
    payload: { chapterIds?: string[]; all?: boolean }
  ) =>
    cmsApi.post<{ published: number; skipped: number; failed: number }>(
      `/series/${seriesId}/chapters/bulk-publish`,
      payload
    ),
  get: (id: string) => cmsApi.get<Chapter>(`/chapters/${id}`),
  create: (seriesId: string, data: Partial<Chapter>) =>
    cmsApi.post<Chapter>(`/series/${seriesId}/chapters`, data),
  update: (id: string, data: Partial<Chapter>) =>
    cmsApi.put<Chapter>(`/chapters/${id}`, data),
  patch: (id: string, data: Record<string, unknown>) =>
    cmsApi.patch<Chapter>(`/chapters/${id}`, data),
  delete: (id: string) => cmsApi.delete(`/chapters/${id}`),
  uploadPages: (id: string, files: File[]) => {
    const formData = new FormData()
    files.forEach((f) => formData.append('files', f))
    return cmsApi.post<{ pages: ChapterPage[]; warnings?: string[] }>(
      `/chapters/${id}/pages`,
      formData
    )
  },
  deletePage: (chapterId: string, pageId: string) =>
    cmsApi.delete(`/chapters/${chapterId}/pages/${pageId}`),
  reorderPages: (id: string, pageIds: string[]) =>
    cmsApi.put(`/chapters/${id}/pages/reorder`, { pageIds }),
  submit: (id: string) => cmsApi.post(`/chapters/${id}/submit`),
  approve: (id: string) => cmsApi.post(`/chapters/${id}/approve`),
  reject: (id: string, reason?: string) =>
    cmsApi.post(`/chapters/${id}/reject`, { reason }),
  publish: (id: string) => cmsApi.post(`/chapters/${id}/publish`),
  unpublish: (id: string) => cmsApi.post(`/chapters/${id}/unpublish`),
  schedule: (id: string, scheduledAt: string) =>
    cmsApi.post(`/chapters/${id}/schedule`, { scheduledAt }),
  unschedule: (id: string) => cmsApi.post(`/chapters/${id}/unschedule`),
  preview: (id: string) => cmsApi.get<PreviewResult>(`/chapters/${id}/preview`),
  approvalLogs: (id: string) =>
    cmsApi.get<ApprovalLog[]>(`/chapters/${id}/approval-logs`),
  auditLogs: (id: string) =>
    cmsApi.get<import('./series').AuditLog[]>(`/chapters/${id}/audit-logs`),
  versions: (id: string) =>
    cmsApi.get<ChapterVersion[]>(`/chapters/${id}/versions`),
  putTextContent: (id: string, content: string) =>
    cmsApi.put(`/chapters/${id}/text-content`, { content }),
  getTextContent: (id: string) =>
    cmsApi.get<{ content: string }>(`/chapters/${id}/text-content`),
  uploadFile: (id: string, file: File, fileType: string) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('fileType', fileType)
    return cmsApi.post(`/chapters/${id}/files`, formData)
  },
}
