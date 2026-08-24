export type Genre = {
  id: string
  name: string
}

export type SeriesGenre = Genre

export type SeriesCard = {
  id: string
  titleVn: string
  titleEn?: string
  slug: string
  thumbnailUrl?: string
  bannerUrl?: string
  format: string
  type: string
  status: string
  author?: string
  synopsisVn?: string
  systemRating?: number
  averageRating?: number
  ratingCount?: number
  viewCount?: number
  favoriteCount?: number
  genreIds?: string[]
  genres?: SeriesGenre[]
  updatedAt?: string
  latestChapter?: {
    id: string
    chapterNumber: number
    titleVn?: string
  }
}

export type ContentBlock = {
  id: string
  title: string
  type: 'carousel' | 'grid'
  items: SeriesCard[]
}

export type HomeResponse = {
  blocks: ContentBlock[]
}

export type HeroBannerItem = {
  id: string
  title: string
  subtitle?: string
  imageUrl: string
  href: string
}

export type InfoPageSection = {
  heading?: string
  body: string
}

export type InfoPageResponse = {
  slug: string
  title: string
  eyebrow?: string
  intro?: string
  sections: InfoPageSection[]
}

export type FaqItem = {
  id: string
  question: string
  answer: string
}

export type ContactInfoResponse = {
  title?: string
  eyebrow?: string
  intro?: string
  supportEmail?: string
  hotline?: string
  address?: string
  formEnabled: boolean
  formIntro?: string
  formSuccessMessage?: string
}

export type SeriesDetail = SeriesCard & {
  synopsisVn?: string
  synopsisEn?: string
  bannerUrl?: string
  titleEn?: string
  artist?: string
  ageRating?: string
  genreIds?: string[]
  genres?: SeriesGenre[]
  contentProviderName?: string
  followCount?: number
  commentEnabled?: boolean
  createdAt?: string
  updatedAt?: string
  chapters: ChapterSummary[]
  averageRating?: number
  ratingCount?: number
  isFavorite?: boolean
  isFavorited?: boolean
  isFollowed?: boolean
  userRating?: number
  /** vị trí đang đọc — dùng để "Tiếp tục đọc", KHÔNG phải tiến độ cả bộ */
  readingProgress?: {
    chapterId: string
    pageNumber: number
    percent: number
  }
  /** % hoàn thành cả bộ — chỉ có khi đã đăng nhập */
  seriesProgress?: SeriesProgressSummary
}

export type ChapterSummary = {
  id: string
  chapterNumber: number
  titleVn?: string
  titleEn?: string
  format: string
  unlockType: string
  publishedAt?: string
  /** đã đọc quá ngưỡng chương này (vĩnh viễn) — chỉ có khi đã đăng nhập */
  isRead?: boolean
}

/** Thông tin bộ truyện kèm trong chapter meta — đủ cho chrome của reader. */
export type ReaderSeriesInfo = {
  id: string
  slug: string
  titleVn: string
  thumbnailUrl?: string
  format?: string
  viewCount?: number
  favoriteCount?: number
  followCount?: number
}

/** Trạng thái của user với bộ truyện — cho các nút tác vụ nhanh trong reader. */
export type ReaderUserState = {
  isFollowed?: boolean
  isFavorited?: boolean
  userRating?: number
  isRead?: boolean
}

export type ChapterMeta = {
  id: string
  seriesId: string
  seriesSlug?: string
  seriesTitle?: string
  chapterNumber: number
  titleVn?: string
  titleEn?: string
  format: string
  unlockType: string
  coinPrice?: number
  publishedAt?: string
  thumbnailUrl?: string
  /** Điều hướng — reader không phải tải cả bộ truyện để biết chương kề */
  prevChapterId?: string
  nextChapterId?: string
  /** Vị trí 1-based trong danh sách chương đã xuất bản */
  chapterIndex?: number
  totalChapters?: number
  series?: ReaderSeriesInfo
  userState?: ReaderUserState
}

/** Bản gọn của chương — chỉ đủ cho lưới chọn chương trong reader. */
export type ChapterRef = {
  id: string
  chapterNumber: number
  titleVn?: string
  unlockType: string
  isRead?: boolean
}

export type ChapterPage = {
  id: string
  pageNumber: number
  imageUrl: string
  width?: number
  height?: number
}

export type ChapterReadResponse = {
  chapter: {
    id: string
    seriesId: string
    chapterNumber: number
    titleVn?: string
    format: string
  }
  pages?: ChapterPage[]
  textContent?: string
  file?: {
    fileUrl: string
    fileType: string
  }
}

export type AppUser = {
  id: string
  email?: string
  phone?: string
  nickname?: string
  avatarUrl?: string
  bio?: string
  isGuest: boolean
  language?: string
}

export type AuthResponse = {
  accessToken: string
  refreshToken: string
  expiresAt: number
  user: AppUser
}

/**
 * % HOÀN THÀNH BỘ TRUYỆN của user hiện tại — số chương đã đọc / số chương đã
 * xuất bản. Luôn nằm gọn trong một object riêng để không lẫn với
 * `ReadingProgress.percent` (vị trí trong một chương).
 */
export type SeriesProgressSummary = {
  readChapters: number
  totalChapters: number
  /** 0-100 */
  percent: number
  /** đã đọc hết mọi chương đã xuất bản (khác với series.status = 'completed') */
  isCaughtUp: boolean
}

export type ReadingProgress = {
  id: string
  seriesId: string
  chapterId: string
  pageNumber: number
  /** VỊ TRÍ TRONG CHƯƠNG hiện tại (0-100) — KHÔNG phải % hoàn thành bộ */
  percent: number
  updatedAt: string
  seriesProgress?: SeriesProgressSummary
  series?: SeriesCard
  chapter?: ChapterSummary
}

export type UpsertProgressResponse = ReadingProgress & {
  /** true khi chính request này vừa đánh dấu chương là đã đọc */
  chapterJustRead: boolean
}

export type Comment = {
  id: string
  chapterId?: string
  seriesId?: string
  userId: string
  parentId?: string
  content: string
  createdAt: string
  updatedAt?: string
  nickname?: string
  avatarUrl?: string
  reactionCount?: number
  replies?: Comment[]
  userReacted?: boolean
}

export type UserSettings = {
  userId: string
  notifyNewChapter: boolean
  notifyPromo: boolean
  notifySystem: boolean
  downloadWifiOnly: boolean
  updatedAt?: string
}

export type RankingType = 'views' | 'rating' | 'new' | 'favorites'

export type RankingPeriod = 'week' | 'month' | 'all'

export type PaginatedResponse<T> = {
  items: T[]
  total: number
  limit: number
  offset: number
}

export type AppNotification = {
  id: string
  type: string
  title: string
  body?: string
  linkUrl?: string
  readAt?: string
  createdAt: string
}

export type AppConfig = {
  siteName: string
  defaultLocale: string
  maintenanceMode: boolean
  maintenanceMessage?: string
  featureFlags: Record<string, unknown>
}

export type ServiceLinkItem = {
  id: string
  category: string
  platform?: string
  label: string
  url: string
  icon?: string
  sortOrder: number
}
