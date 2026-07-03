export const CMS_ILLUSTRATIONS = {
  login: '/illustrations/dverse-mascot-login.png',
  emptySeries: '/illustrations/dverse-empty-series.png',
  emptyChapters: '/illustrations/dverse-empty-chapters.png',
  dashboard: '/illustrations/dverse-dashboard-deco.png',
} as const

export type CmsIllustrationKey = keyof typeof CMS_ILLUSTRATIONS

export function illustrationSrc(key: CmsIllustrationKey): string {
  return CMS_ILLUSTRATIONS[key]
}
