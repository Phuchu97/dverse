import { pageScrimLight } from '@/lib/overlays'

export const PAGE_BACKGROUNDS = {
  dashboard: {
    dark: '/illustrations/backgrounds/dverse-bg-dashboard.png',
    light: '/illustrations/backgrounds/dverse-bg-dashboard-light.png',
  },
  contentProviders: {
    dark: '/illustrations/backgrounds/dverse-bg-content-providers.png',
    light: '/illustrations/backgrounds/dverse-bg-dashboard-light.png',
  },
  series: {
    dark: '/illustrations/backgrounds/dverse-bg-series.png',
    light: '/illustrations/backgrounds/dverse-bg-dashboard-light.png',
  },
  chapters: {
    dark: '/illustrations/backgrounds/dverse-bg-chapters.png',
    light: '/illustrations/backgrounds/dverse-bg-dashboard-light.png',
  },
  appUsers: {
    dark: '/illustrations/backgrounds/dverse-bg-app-users.png',
    light: '/illustrations/backgrounds/dverse-bg-dashboard-light.png',
  },
  cmsUsers: {
    dark: '/illustrations/backgrounds/dverse-bg-cms-users.png',
    light: '/illustrations/backgrounds/dverse-bg-dashboard-light.png',
  },
  roles: {
    dark: '/illustrations/backgrounds/dverse-bg-roles.png',
    light: '/illustrations/backgrounds/dverse-bg-dashboard-light.png',
  },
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

export function pageBackgroundSrc(
  pathname: string,
  theme: ThemeMode = 'dark'
): string {
  const key = resolvePageBackground(pathname)
  return PAGE_BACKGROUNDS[key][theme]
}

export function pageBackgroundOpacity(theme: ThemeMode): string {
  return theme === 'light'
    ? 'opacity-[0.05] saturate-[0.35]'
    : 'opacity-[0.58] saturate-[0.95]'
}

export function pageBackgroundScrim(theme: ThemeMode): string {
  return theme === 'light'
    ? pageScrimLight
    : 'from-background/50 via-background/35 to-background/55'
}
