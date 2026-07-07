import i18n from '@/lib/i18n'

export const CONTENT_FORMATS = [
  { value: 'manga', labelKey: 'manga' },
  { value: 'light_novel', labelKey: 'light_novel' },
] as const

export type ContentFormat = (typeof CONTENT_FORMATS)[number]['value']

const IMAGE_FORMATS = new Set(['manga', 'webtoon'])
const TEXT_FORMATS = new Set(['light_novel', 'text'])

function tw(key: string, defaultValue?: string) {
  return (i18n.t as (k: string, o?: { defaultValue?: string }) => string)(
    key,
    defaultValue ? { defaultValue } : undefined
  )
}

export function normalizeContentFormat(value?: string): ContentFormat {
  if (!value || value === 'webtoon') return 'manga'
  if (['text', 'ebook', 'pdf', 'epub'].includes(value)) return 'light_novel'
  if (value === 'light_novel' || value === 'manga') return value
  return 'manga'
}

export function getContentFormatLabel(value?: string): string {
  const normalized = normalizeContentFormat(value)
  return tw(`workflow:contentFormat.${normalized}.label`, normalized)
}

export function getContentFormatDescription(value?: string): string {
  const normalized = normalizeContentFormat(value)
  return tw(`workflow:contentFormat.${normalized}.description`, '')
}

export function isImageContentFormat(value?: string): boolean {
  return IMAGE_FORMATS.has(normalizeContentFormat(value))
}

export function isTextContentFormat(value?: string): boolean {
  return TEXT_FORMATS.has(normalizeContentFormat(value))
}
