export type SeriesCard = {
  id: string
  titleVn: string
  titleEn?: string
  slug: string
  thumbnailUrl?: string
  format: string
  type: string
  status: string
  author?: string
  systemRating?: number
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

export type SeriesDetail = SeriesCard & {
  synopsisVn?: string
  synopsisEn?: string
  bannerUrl?: string
  genreIds?: string[]
  chapters: ChapterSummary[]
  averageRating?: number
  ratingCount?: number
  isFavorite?: boolean
  isFavorited?: boolean
  isFollowed?: boolean
  userRating?: number
  readingProgress?: {
    chapterId: string
    pageNumber: number
    percent: number
  }
}

export type ChapterSummary = {
  id: string
  chapterNumber: number
  titleVn?: string
  titleEn?: string
  format: string
  unlockType: string
  publishedAt?: string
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

export type ReadingProgress = {
  id: string
  seriesId: string
  chapterId: string
  pageNumber: number
  percent: number
  updatedAt: string
  series?: SeriesCard
  chapter?: ChapterSummary
}

export type Comment = {
  id: string
  chapterId: string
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

export type RankingType = 'views' | 'rating' | 'new'

export type PaginatedResponse<T> = {
  items: T[]
  total: number
  limit: number
  offset: number
}
