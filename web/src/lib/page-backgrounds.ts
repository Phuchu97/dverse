import {
  pageScrimLightDefault,
  pageScrimLightHome,
  pageScrimLightReader,
} from '@/lib/overlays'

export const PAGE_BACKGROUNDS = {
  home: {
    dark: '/backgrounds/dverse-bg-home.png',
    light: '/backgrounds/dverse-bg-home-light.png',
  },
  search: {
    dark: '/backgrounds/dverse-bg-search.png',
    light: '/backgrounds/dverse-bg-home-light.png',
  },
  series: {
    dark: '/backgrounds/dverse-bg-series.png',
    light: '/backgrounds/dverse-bg-home-light.png',
  },
  reader: {
    dark: '/backgrounds/dverse-bg-reader.png',
    light: '/backgrounds/dverse-bg-home-light.png',
  },
  auth: {
    dark: '/backgrounds/dverse-bg-auth-ticket-booth.png',
    light: '/backgrounds/dverse-bg-auth-ticket-booth-light.png',
  },
  library: {
    dark: '/backgrounds/dverse-bg-library.png',
    light: '/backgrounds/dverse-bg-home-light.png',
  },
  account: {
    dark: '/backgrounds/dverse-bg-account.png',
    light: '/backgrounds/dverse-bg-home-light.png',
  },
  info: {
    dark: '/backgrounds/dverse-bg-info.png',
    light: '/backgrounds/dverse-bg-home-light.png',
  },
} as const

export type PageBackgroundKey = keyof typeof PAGE_BACKGROUNDS
export type ThemeMode = 'light' | 'dark'

/** Longest-prefix match for nested routes. */
export function resolvePageBackground(pathname: string): PageBackgroundKey {
  if (pathname.startsWith('/chuong/')) return 'reader'
  if (pathname.startsWith('/truyen/')) return 'series'
  if (pathname.startsWith('/tim-kiem')) return 'search'
  if (pathname.startsWith('/dang-nhap') || pathname.startsWith('/dang-ky') || pathname.startsWith('/quen-mat-khau')) return 'auth'
  if (pathname.startsWith('/thu-vien')) return 'library'
  if (pathname.startsWith('/tai-khoan')) return 'account'
  if (
    pathname.startsWith('/dieu-khoan') ||
    pathname.startsWith('/chinh-sach') ||
    pathname.startsWith('/faq') ||
    pathname.startsWith('/lien-he')
  ) {
    return 'info'
  }
  return 'home'
}

export function pageBackgroundSrc(pathname: string, theme: ThemeMode = 'dark'): string {
  const key = resolvePageBackground(pathname)
  return PAGE_BACKGROUNDS[key][theme]
}

const OPACITY: Partial<Record<PageBackgroundKey, { light: string; dark: string }>> = {
  reader: {
    light: 'opacity-[0.14] brightness-[1.02] saturate-[0.35]',
    dark: 'opacity-[0.28] saturate-[0.92]',
  },
  auth: {
    light: 'opacity-[0.72] saturate-[0.88]',
    dark: 'opacity-[0.35] saturate-[0.92]',
  },
  home: {
    light: 'opacity-[0.22] saturate-[0.55]',
    dark: 'opacity-[0.55] saturate-[0.92]',
  },
}

export function pageBackgroundOpacity(key: PageBackgroundKey, theme: ThemeMode = 'dark'): string {
  const preset = OPACITY[key]
  if (preset) return preset[theme]
  return theme === 'light'
    ? 'opacity-[0.16] brightness-[1.03] saturate-[0.4]'
    : 'opacity-[0.55] saturate-[0.92]'
}

const POSITION: Record<PageBackgroundKey, string> = {
  home: 'object-center',
  search: 'object-right-center',
  series: 'object-right-top',
  reader: 'object-center',
  auth: 'object-center',
  library: 'object-left-center',
  account: 'object-right-center',
  info: 'object-left-top',
}

export function pageBackgroundPosition(key: PageBackgroundKey): string {
  return POSITION[key]
}

const SCRIM: Partial<Record<PageBackgroundKey, { light: string; dark: string }>> = {
  reader: {
    light: pageScrimLightReader,
    dark: 'from-background/75 via-background/60 to-background/80',
  },
  home: {
    light: pageScrimLightHome,
    dark: 'from-background/55 via-background/40 to-background/60',
  },
  auth: {
    light: 'from-background/90 via-background/78 to-background/85',
    dark: 'from-background/75 via-background/60 to-background/80',
  },
}

export function pageBackgroundScrim(key: PageBackgroundKey, theme: ThemeMode = 'dark'): string {
  const preset = SCRIM[key]
  if (preset) return preset[theme]
  return theme === 'light'
    ? pageScrimLightDefault
    : 'from-background/55 via-background/40 to-background/60'
}
