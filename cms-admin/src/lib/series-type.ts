export const SERIES_TYPES = [
  {
    value: 'series',
    label: 'Series',
    description: 'Multi-chapter title with a full chapter pipeline.',
  },
  {
    value: 'oneshot',
    label: 'Oneshot',
    description: 'Standalone story — exactly one chapter, no episode list.',
  },
] as const

export type SeriesType = (typeof SERIES_TYPES)[number]['value']

export function normalizeSeriesType(value?: string): SeriesType {
  return value === 'oneshot' ? 'oneshot' : 'series'
}

export function isOneshotSeries(type?: string): boolean {
  return normalizeSeriesType(type) === 'oneshot'
}

export function getSeriesTypeLabel(type?: string): string {
  const normalized = normalizeSeriesType(type)
  return SERIES_TYPES.find((t) => t.value === normalized)?.label ?? normalized
}
