import i18n from '@/lib/i18n'

export const CONTENT_FORMATS = [
  { value: 'manga', labelKey: 'manga' },
  { value: 'webtoon', labelKey: 'webtoon' },
  { value: 'light_novel', labelKey: 'light_novel' },
  { value: 'novel', labelKey: 'novel' },
] as const

export type ContentFormat = (typeof CONTENT_FORMATS)[number]['value']

const IMAGE_FORMATS = new Set<ContentFormat>(['manga', 'webtoon'])
const TEXT_FORMATS = new Set<string>(['light_novel', 'novel', 'text'])

function tw(key: string, defaultValue?: string) {
  return (i18n.t as (k: string, o?: { defaultValue?: string }) => string)(
    key,
    defaultValue ? { defaultValue } : undefined
  )
}

export function isKnownContentFormat(value?: string): value is ContentFormat {
  return CONTENT_FORMATS.some((item) => item.value === value)
}

export function normalizeContentFormat(value?: string): ContentFormat {
  if (!value) return 'manga'
  if (['text', 'ebook', 'pdf', 'epub'].includes(value)) return 'light_novel'
  if (isKnownContentFormat(value)) return value
  return 'manga'
}

export function getContentFormatDisplay(
  code: string,
  metadata?: { name?: string; description?: string }
): { label: string; description: string } {
  return {
    label: metadata?.name?.trim() || getContentFormatLabel(code),
    description:
      metadata?.description?.trim() || getContentFormatDescription(code),
  }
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
