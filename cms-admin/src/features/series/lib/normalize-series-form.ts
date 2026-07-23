import type { Series } from '@/lib/api'
import { normalizeSeriesType } from '@/lib/series-type'

export const SERIES_STATUSES = [
  'ongoing',
  'completed',
  'hiatus',
  'upcoming',
] as const

export type SeriesStatus = (typeof SERIES_STATUSES)[number]

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string')
}

function asDateInput(value: unknown): string {
  if (typeof value !== 'string' || !value) return ''
  return value.slice(0, 10)
}

export function normalizeSeriesStatus(value: unknown): SeriesStatus {
  return typeof value === 'string' &&
    SERIES_STATUSES.includes(value as SeriesStatus)
    ? (value as SeriesStatus)
    : 'ongoing'
}

export function buildSeriesFormState(series: Series) {
  return {
    titleVn: series.titleVn ?? '',
    titleEn: series.titleEn ?? '',
    author: series.author ?? '',
    artist: series.artist ?? '',
    publisher: series.publisher ?? '',
    synopsisVn: series.synopsisVn ?? '',
    synopsisEn: series.synopsisEn ?? '',
    status: normalizeSeriesStatus(series.status),
    seoSlug: series.seoSlug ?? '',
    seoMetaDescription: series.seoMetaDescription ?? '',
    thumbnailUrl: series.thumbnailUrl ?? '',
    bannerUrl: series.bannerUrl ?? '',
    commentEnabled: series.commentEnabled ?? true,
    ageRating: series.ageRating ?? '',
    licenseOwner: series.licenseOwner ?? '',
    licenseStartAt: asDateInput(series.licenseStartAt),
    licenseEndAt: asDateInput(series.licenseEndAt),
    systemRating: series.systemRating?.toString() ?? '',
    adminRating: series.adminRating?.toString() ?? '',
    genreIds: asStringArray(series.genreIds),
    tropeIds: asStringArray(series.tropeIds),
    moodIds: asStringArray(series.moodIds),
    contentWarning: asStringArray(series.contentWarning),
    type: normalizeSeriesType(series.type),
    format: series.format ?? '',
  }
}
