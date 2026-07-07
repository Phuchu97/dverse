import i18n from '@/lib/i18n'

export const SERIES_TYPES = [
  { value: 'series', labelKey: 'series' },
  { value: 'oneshot', labelKey: 'oneshot' },
] as const

export type SeriesType = (typeof SERIES_TYPES)[number]['value']

function tw(key: string, defaultValue?: string) {
  return (i18n.t as (k: string, o?: { defaultValue?: string }) => string)(
    key,
    defaultValue ? { defaultValue } : undefined
  )
}

export function normalizeSeriesType(value?: string): SeriesType {
  return value === 'oneshot' ? 'oneshot' : 'series'
}

export function isOneshotSeries(type?: string): boolean {
  return normalizeSeriesType(type) === 'oneshot'
}

export function getSeriesTypeLabel(type?: string): string {
  const normalized = normalizeSeriesType(type)
  return tw(`workflow:seriesType.${normalized}.label`, normalized)
}

export function getSeriesTypeDescription(type?: string): string {
  const normalized = normalizeSeriesType(type)
  return tw(`workflow:seriesType.${normalized}.description`, '')
}
