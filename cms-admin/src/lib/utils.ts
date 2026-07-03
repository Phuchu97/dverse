import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function sleep(ms: number = 1000) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Generates page numbers for pagination with ellipsis (sliding window).
 * Near the start/end the window expands so the page after the current one stays visible.
 *
 * Examples (99 pages):
 * - Page 1: [1, 2, 3, '...', 99]
 * - Page 3: [1, 2, 3, 4, '...', 99]
 * - Page 9: [1, '...', 8, 9, 10, '...', 99]
 * - Page 97: [1, '...', 96, 97, 98, 99]
 */
export function getPageNumbers(currentPage: number, totalPages: number) {
  const current = Math.min(Math.max(1, currentPage), totalPages)

  if (totalPages <= 1) return [1]
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  if (current <= 3) {
    const end = Math.min(Math.max(3, current + 1), totalPages)
    const pages = Array.from({ length: end }, (_, i) => i + 1)
    if (end < totalPages) {
      return [...pages, '...', totalPages]
    }
    return pages
  }

  if (current >= totalPages - 2) {
    const visibleCount = Math.min(
      Math.max(3, totalPages - current + 1),
      totalPages
    )
    const start = totalPages - visibleCount + 1
    const pages = Array.from({ length: visibleCount }, (_, i) => start + i)
    if (start > 2) {
      return [1, '...', ...pages]
    }
    return pages
  }

  return [
    1,
    '...',
    current - 1,
    current,
    current + 1,
    '...',
    totalPages,
  ]
}

/**
 * Initials from a display name: first character of the first word + first
 * character of the last word. One word only: first two characters. Empty: `?`.
 */
export function getDisplayNameInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  const first = parts[0][0] ?? ''
  const last = parts[parts.length - 1]?.[0] ?? ''
  return (first + last).toUpperCase()
}
