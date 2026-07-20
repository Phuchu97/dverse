/**
 * Ảnh nền theo trang — chỉ dùng ở dark mode.
 * Light mode dùng ambient CSS (xem PageBackground) vì ảnh minh hoạ tông lạnh
 * đè lên nền giấy ấm gây loá / bợt màu.
 */

export const PAGE_BACKGROUNDS = {
  dashboard: '/illustrations/backgrounds/dverse-bg-dashboard.png',
  contentProviders: '/illustrations/backgrounds/dverse-bg-content-providers.png',
  series: '/illustrations/backgrounds/dverse-bg-series.png',
  chapters: '/illustrations/backgrounds/dverse-bg-chapters.png',
  appUsers: '/illustrations/backgrounds/dverse-bg-app-users.png',
  cmsUsers: '/illustrations/backgrounds/dverse-bg-cms-users.png',
  roles: '/illustrations/backgrounds/dverse-bg-roles.png',
} as const

export type PageBackgroundKey = keyof typeof PAGE_BACKGROUNDS
export type ThemeMode = 'light' | 'dark'

/** Longest-prefix match for nested routes (e.g. /series/$id/edit → series). */
export function resolvePageBackground(pathname: string): PageBackgroundKey {
  if (pathname.startsWith('/content-providers')) return 'contentProviders'
  if (pathname.startsWith('/series')) return 'series'
  if (pathname.startsWith('/chapters')) return 'chapters'
  if (pathname.startsWith('/app-users')) return 'appUsers'
  if (pathname.startsWith('/cms-users')) return 'cmsUsers'
  if (pathname.startsWith('/roles')) return 'roles'
  if (pathname.startsWith('/settings')) return 'dashboard'
  return 'dashboard'
}

export function pageBackgroundSrc(pathname: string): string {
  return PAGE_BACKGROUNDS[resolvePageBackground(pathname)]
}
