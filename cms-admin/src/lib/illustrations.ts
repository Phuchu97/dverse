export const CMS_ILLUSTRATIONS = {
  /** CMS admin login — dark: quầy cấp pass truy cập hệ thống */
  login: '/illustrations/dverse-cms-login-dark.png',
  loginLight: '/illustrations/dverse-cms-login-light.png',
  emptySeries: '/illustrations/dverse-empty-series.png',
  emptyChapters: '/illustrations/dverse-empty-chapters.png',
  dashboard: '/illustrations/dverse-dashboard-deco.png',
} as const

export type CmsIllustrationKey = keyof typeof CMS_ILLUSTRATIONS

export function illustrationSrc(key: CmsIllustrationKey): string {
  return CMS_ILLUSTRATIONS[key]
}
