export const PAGE_BACKGROUNDS = {
  home: '/backgrounds/dverse-bg-home.png',
  search: '/backgrounds/dverse-bg-search.png',
  series: '/backgrounds/dverse-bg-series.png',
  reader: '/backgrounds/dverse-bg-reader.png',
  auth: '/backgrounds/dverse-bg-auth.png',
  library: '/backgrounds/dverse-bg-library.png',
  account: '/backgrounds/dverse-bg-account.png',
  info: '/backgrounds/dverse-bg-info.png',
} as const

export type PageBackgroundKey = keyof typeof PAGE_BACKGROUNDS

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
    pathname.startsWith('/faq')
  ) {
    return 'info'
  }
  return 'home'
}

export function pageBackgroundSrc(pathname: string): string {
  return PAGE_BACKGROUNDS[resolvePageBackground(pathname)]
}

const OPACITY: Partial<Record<PageBackgroundKey, string>> = {
  reader: 'opacity-[0.22] dark:opacity-[0.28]',
}

export function pageBackgroundOpacity(key: PageBackgroundKey): string {
  return OPACITY[key] ?? 'opacity-[0.42] dark:opacity-[0.55]'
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

const SCRIM: Partial<Record<PageBackgroundKey, string>> = {
  reader: 'from-background/75 via-background/60 to-background/80',
}

export function pageBackgroundScrim(key: PageBackgroundKey): string {
  return SCRIM[key] ?? 'from-background/55 via-background/40 to-background/60'
}
