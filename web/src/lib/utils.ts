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
