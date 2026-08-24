import { apiClient } from './client'
import type { CommentTarget } from '@/lib/comment-target'
import type {
  AppConfig,
  AppNotification,
  AppUser,
  AuthResponse,
  ChapterMeta,
  ChapterRef,
  ChapterReadResponse,
  Comment,
  HomeResponse,
  HeroBannerItem,
  InfoPageResponse,
  FaqItem,
  ContactInfoResponse,
  PaginatedResponse,
  RankingPeriod,
  RankingType,
  ReadingProgress,
  SeriesCard,
  SeriesDetail,
  ServiceLinkItem,
  UpsertProgressResponse,
  UserSettings,
} from './types'

export type LibraryTabId = 'reading' | 'following' | 'favorites' | 'completed'

type LibraryListResponse<T = ReadingProgress | SeriesCard> = PaginatedResponse<T> & {
  tab: LibraryTabId
}

function fetchLibrary<T extends ReadingProgress | SeriesCard>(
  tab: LibraryTabId,
  page = 1,
  limit = 10
) {
  return apiClient
    .get<LibraryListResponse<T>>('/app/library', { params: { tab, page, limit } })
    .then((r) => r.data)
}

export const appApi = {
  guest: () => apiClient.post<AuthResponse>('/app/auth/guest').then((r) => r.data),

  login: (data: { email?: string; phone?: string; password: string }) =>
    apiClient.post<AuthResponse>('/app/auth/login', data).then((r) => r.data),

  register: (data: {
    email?: string
    phone?: string
    password: string
    nickname?: string
  }) => apiClient.post<AuthResponse>('/app/auth/register', data).then((r) => r.data),

  oauthGoogle: (idToken: string) =>
    apiClient
      .post<AuthResponse>('/app/auth/oauth/google', { idToken })
      .then((r) => r.data),

  oauthFacebook: (accessToken: string) =>
    apiClient
      .post<AuthResponse>('/app/auth/oauth/facebook', { accessToken })
      .then((r) => r.data),

  me: () => apiClient.get<AppUser>('/app/auth/me').then((r) => r.data),

  home: () => apiClient.get<HomeResponse>('/app/home').then((r) => r.data),

  listBanners: (params?: { position?: string; platform?: string }) =>
    apiClient
      .get<{ items: HeroBannerItem[] }>('/app/banners', { params })
      .then((r) => r.data.items),

  getInfoPage: (slug: string) =>
    apiClient.get<InfoPageResponse>(`/app/pages/${slug}`).then((r) => r.data),

  listFaq: () =>
    apiClient.get<{ items: FaqItem[] }>('/app/faq').then((r) => r.data.items),

  getContact: () => apiClient.get<ContactInfoResponse>('/app/contact').then((r) => r.data),

  submitContact: (data: {
    name: string
    email?: string
    phone?: string
    subject?: string
    message: string
  }) => apiClient.post<{ ok: boolean; message?: string }>('/app/contact', data).then((r) => r.data),

  listGenres: () =>
    apiClient.get<{ items: import('./types').Genre[] }>('/app/genres').then((r) => r.data.items),

  rankings: (type: RankingType = 'views', limit = 20, offset = 0, period: RankingPeriod = 'all') =>
    apiClient
      .get<{
        type: RankingType
        period?: RankingPeriod
        items: SeriesCard[]
        limit: number
        offset?: number
        total?: number
      }>('/app/rankings', {
        params: {
          type,
          limit,
          offset: offset > 0 ? offset : undefined,
          period: type === 'views' && period !== 'all' ? period : undefined,
        },
      })
      .then((r) => r.data),

  searchSeries: (params: {
    q?: string
    format?: string
    genreId?: string
    status?: string
    sort?: string
    limit?: number
    offset?: number
  }) =>
    apiClient
      .get<PaginatedResponse<SeriesCard>>('/app/series', { params })
      .then((r) => r.data),

  getSeries: (slug: string) =>
    apiClient.get<SeriesDetail>(`/app/series/${slug}`).then((r) => r.data),

  /** Danh sách chương gọn, phân trang — cho lưới chọn chương của reader. */
  listSeriesChapters: (slug: string, page = 1, limit = 60) =>
    apiClient
      .get<PaginatedResponse<ChapterRef>>(`/app/series/${slug}/chapters`, {
        params: { page, limit },
      })
      .then((r) => r.data),

  getChapter: (id: string) =>
    apiClient.get<ChapterMeta>(`/app/chapters/${id}`).then((r) => r.data),

  readChapter: (id: string) =>
    apiClient.get<ChapterReadResponse>(`/app/chapters/${id}/read`).then((r) => r.data),

  previewChapter: (id: string) =>
    apiClient.get<ChapterReadResponse & { limited?: boolean }>(`/app/chapters/${id}/preview`).then((r) => r.data),

  upsertProgress: (data: {
    seriesId: string
    chapterId: string
    pageNumber?: number
    /** vị trí trong chương (0-100) — bắt buộc, server dùng để xét ngưỡng đã đọc */
    percent: number
  }) =>
    apiClient
      .post<UpsertProgressResponse>('/app/reading-progress', data)
      .then((r) => r.data),

  listLibrary: fetchLibrary,

  listReading: (page = 1, limit = 10) => fetchLibrary<ReadingProgress>('reading', page, limit),

  listFavorites: (page = 1, limit = 10) => fetchLibrary<SeriesCard>('favorites', page, limit),

  listCompleted: (page = 1, limit = 10) => fetchLibrary<SeriesCard>('completed', page, limit),

  addFavorite: (seriesId: string) =>
    apiClient.post('/app/library/favorites', { seriesId }).then((r) => r.data),

  removeFavorite: (seriesId: string) =>
    apiClient.delete(`/app/library/favorites/${seriesId}`).then((r) => r.data),

  listFollowing: (page = 1, limit = 10) => fetchLibrary<SeriesCard>('following', page, limit),

  followSeries: (seriesId: string) =>
    apiClient.post('/app/following', { seriesId }).then((r) => r.data),

  unfollowSeries: (seriesId: string) =>
    apiClient.delete(`/app/following/${seriesId}`).then((r) => r.data),

  listComments: (
    target: CommentTarget,
    options: {
      sort?: 'newest' | 'oldest'
      page?: number
      limit?: number
    } = {}
  ) => {
    const { sort = 'newest', page = 1, limit = 10 } = options
    const params = { sort, page, limit }
    if (target.scope === 'chapter') {
      return apiClient
        .get<{ items: Comment[]; total: number; limit: number; offset: number; sort: string }>(
          `/app/chapters/${target.id}/comments`,
          { params }
        )
        .then((r) => r.data)
    }
    return apiClient
      .get<{ items: Comment[]; total: number; limit: number; offset: number; sort: string }>(
        `/app/comments/series/${target.id}`,
        { params }
      )
      .then((r) => r.data)
  },

  createComment: (target: CommentTarget, content: string, parentId?: string) => {
    const body = { content, parentId }
    if (target.scope === 'chapter') {
      return apiClient
        .post<Comment>(`/app/chapters/${target.id}/comments`, body)
        .then((r) => r.data)
    }
    return apiClient
      .post<Comment>(`/app/comments/series/${target.id}`, body)
      .then((r) => r.data)
  },

  updateComment: (commentId: string, content: string) =>
    apiClient.patch(`/app/comments/${commentId}`, { content }).then((r) => r.data),

  deleteComment: (commentId: string) =>
    apiClient.delete(`/app/comments/${commentId}`).then((r) => r.data),

  addReaction: (commentId: string, reaction = 'like') =>
    apiClient.post(`/app/comments/${commentId}/reactions`, { reaction }).then((r) => r.data),

  removeReaction: (commentId: string) =>
    apiClient.delete(`/app/comments/${commentId}/reactions`).then((r) => r.data),

  upsertRating: (seriesId: string, rating: number) =>
    apiClient.put(`/app/ratings/series/${seriesId}`, { rating }).then((r) => r.data),

  getRating: (seriesId: string) =>
    apiClient
      .get<{ averageRating: number; ratingCount: number; userRating?: number }>(
        `/app/ratings/series/${seriesId}`
      )
      .then((r) => r.data),

  createReport: (data: {
    entityType: string
    entityId: string
    reason: string
    description?: string
  }) =>
    apiClient
      .post('/app/reports', {
        entityType: data.entityType,
        entityId: data.entityId,
        reason: data.reason,
        details: data.description,
      })
      .then((r) => r.data),

  getProfile: () => apiClient.get<AppUser>('/app/account').then((r) => r.data),

  updateProfile: (data: Partial<Pick<AppUser, 'nickname' | 'bio' | 'avatarUrl' | 'language'>>) =>
    apiClient.patch<AppUser>('/app/account', data).then((r) => r.data),

  updatePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiClient.patch('/app/account/password', data).then((r) => r.data),

  getSettings: () => apiClient.get<UserSettings>('/app/account/settings').then((r) => r.data),

  updateSettings: (data: Partial<Omit<UserSettings, 'userId' | 'updatedAt'>>) =>
    apiClient.patch<UserSettings>('/app/account/settings', data).then((r) => r.data),

  // ---- Notifications (FCM + in-app) ----

  registerDeviceToken: (token: string, platform = 'web') =>
    apiClient.post('/app/device-tokens', { token, platform }).then((r) => r.data),

  unregisterDeviceToken: (token: string) =>
    apiClient
      .delete('/app/device-tokens', { data: { token, platform: 'web' } })
      .then((r) => r.data),

  listNotifications: (params?: { page?: number; limit?: number }) =>
    apiClient
      .get<{ items: AppNotification[]; total: number; unreadCount: number }>(
        '/app/notifications',
        { params }
      )
      .then((r) => r.data),

  markNotificationsRead: (data: { ids?: string[]; all?: boolean }) =>
    apiClient.post('/app/notifications/read', data).then((r) => r.data),

  // ---- Public config + service links ----

  getAppConfig: () => apiClient.get<AppConfig>('/app/config').then((r) => r.data),

  listServiceLinks: () =>
    apiClient
      .get<{ items: ServiceLinkItem[] }>('/app/service-links')
      .then((r) => r.data.items),
}
