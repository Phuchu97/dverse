import { cmsApi } from './client'

export type CampaignAudience = 'all' | 'registered' | 'series_followers'

export type CampaignStatus =
  | 'draft'
  | 'scheduled'
  | 'sending'
  | 'sent'
  | 'failed'

export type NotificationCampaign = {
  id: string
  title: string
  body: string
  linkUrl?: string
  audienceType: CampaignAudience
  audienceSeriesId?: string
  audienceSeries?: { id: string; titleVn: string }
  status: CampaignStatus
  scheduledAt?: string
  sentAt?: string
  sentCount: number
  createdBy?: string
  createdAt: string
  updatedAt?: string
}

export type CampaignPayload = {
  title: string
  body: string
  linkUrl?: string
  audienceType: CampaignAudience
  audienceSeriesId?: string | null
  scheduledAt?: string | null
  sendNow?: boolean
}

export type NotificationRule = {
  id: string
  eventType: 'new_chapter' | 'series_completed'
  enabled: boolean
  titleTemplate: string
  bodyTemplate: string
  updatedAt: string
}

export type CacheScope = 'all' | 'home' | 'series' | 'metadata' | 'rankings'

export type ServiceLink = {
  id: string
  category: string
  platform?: string
  label: string
  url: string
  icon?: string
  sortOrder: number
  isVisible: boolean
  createdAt: string
  updatedAt?: string
}

export type AppSettings = {
  id: string
  siteName: string
  defaultLocale: string
  maintenanceMode: boolean
  maintenanceMessage?: string
  featureFlags: Record<string, unknown>
  updatedAt: string
}

export const systemApi = {
  listCampaigns: (params?: { page?: number; perPage?: number }) =>
    cmsApi.get<{
      items: NotificationCampaign[]
      total: number
      page: number
      perPage: number
    }>('/system/campaigns', { params }),
  createCampaign: (data: CampaignPayload) =>
    cmsApi.post<NotificationCampaign>('/system/campaigns', data),
  updateCampaign: (id: string, data: CampaignPayload) =>
    cmsApi.patch<NotificationCampaign>(`/system/campaigns/${id}`, data),
  deleteCampaign: (id: string) => cmsApi.delete(`/system/campaigns/${id}`),
  sendCampaign: (id: string) => cmsApi.post(`/system/campaigns/${id}/send`),

  listNotificationRules: () =>
    cmsApi.get<{ items: NotificationRule[] }>('/system/notification-rules'),
  updateNotificationRule: (
    id: string,
    data: Partial<Pick<NotificationRule, 'enabled' | 'titleTemplate' | 'bodyTemplate'>>
  ) =>
    cmsApi.patch<{ items: NotificationRule[] }>(
      `/system/notification-rules/${id}`,
      data
    ),

  clearCache: (scope: CacheScope) =>
    cmsApi.post<{ message: string; scope: string }>('/system/cache/clear', {
      scope,
    }),

  listServiceLinks: () =>
    cmsApi.get<{ items: ServiceLink[] }>('/system/service-links'),
  createServiceLink: (data: Partial<ServiceLink>) =>
    cmsApi.post<ServiceLink>('/system/service-links', data),
  updateServiceLink: (id: string, data: Partial<ServiceLink>) =>
    cmsApi.put(`/system/service-links/${id}`, data),
  deleteServiceLink: (id: string) =>
    cmsApi.delete(`/system/service-links/${id}`),
  reorderServiceLinks: (ids: string[]) =>
    cmsApi.put('/system/service-links/reorder', { ids }),

  getAppSettings: () => cmsApi.get<AppSettings>('/system/app-settings'),
  updateAppSettings: (data: Partial<AppSettings>) =>
    cmsApi.put<AppSettings>('/system/app-settings', data),
}
