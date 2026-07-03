export const CONTENT_FORMATS = [
  {
    value: 'manga',
    label: 'Truyện tranh',
    description: 'Upload image pages — vertical or horizontal reading.',
  },
  {
    value: 'light_novel',
    label: 'Truyện chữ',
    description: 'Write or paste text for each chapter.',
  },
] as const

export type ContentFormat = (typeof CONTENT_FORMATS)[number]['value']

const IMAGE_FORMATS = new Set(['manga', 'webtoon'])
const TEXT_FORMATS = new Set(['light_novel', 'text'])

export function normalizeContentFormat(value?: string): ContentFormat {
  if (!value || value === 'webtoon') return 'manga'
  if (['text', 'ebook', 'pdf', 'epub'].includes(value)) return 'light_novel'
  if (value === 'light_novel' || value === 'manga') return value
  return 'manga'
}

export function getContentFormatLabel(value?: string): string {
  const normalized = normalizeContentFormat(value)
  return CONTENT_FORMATS.find((f) => f.value === normalized)?.label ?? normalized
}

export function isImageContentFormat(value?: string): boolean {
  return IMAGE_FORMATS.has(normalizeContentFormat(value))
}

export function isTextContentFormat(value?: string): boolean {
  return TEXT_FORMATS.has(normalizeContentFormat(value))
}
