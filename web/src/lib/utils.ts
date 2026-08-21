import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatViewCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

/** Relative time in Vietnamese (e.g. “2 giờ trước”). */
export function formatTimeAgoVi(iso?: string | null): string {
  if (!iso) return '—'
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return '—'
  const diff = Date.now() - then
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'Vừa xong'
  if (mins < 60) return `${mins} phút trước`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'Hôm qua'
  if (days < 30) return `${days} ngày trước`
  return new Date(iso).toLocaleDateString('vi-VN')
}

export function formatGenreLabels(
  genres?: { name: string }[] | null,
  limit = 3
): string {
  if (!genres?.length) return ''
  return genres
    .slice(0, limit)
    .map((g) => g.name)
    .filter(Boolean)
    .join(' · ')
}

export function formatDateVi(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

const FORMAT_LABELS: Record<string, string> = {
  manga: 'Manga / Truyện tranh',
  comic: 'Manga / Truyện tranh',
  light_novel: 'Light Novel / Tiểu thuyết',
  text: 'Light Novel / Tiểu thuyết',
}

export function formatSeriesFormat(format?: string): string {
  if (!format) return '—'
  return FORMAT_LABELS[format] ?? format.replace(/_/g, ' ')
}

const AGE_RATING_LABELS: Record<string, string> = {
  all: 'Tất cả độ tuổi',
  '13+': '13+',
  '16+': '16+',
  '18+': '18+',
}

export function formatAgeRating(ageRating?: string | null): string {
  const key = ageRating?.trim().toLowerCase()
  if (!key) return '—'
  return AGE_RATING_LABELS[key] ?? ageRating!.trim()
}
