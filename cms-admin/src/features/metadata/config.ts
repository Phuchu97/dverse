import type { MetadataType } from '@/lib/api/metadata'

export type MetadataTabConfig = {
  type: MetadataType
  labelKey: string
  pageKey: string
  creatable: boolean
  codeKeyed?: boolean
}

export const METADATA_TABS: MetadataTabConfig[] = [
  { type: 'genres', labelKey: 'tabs.genres', pageKey: 'genres', creatable: true },
  { type: 'tropes', labelKey: 'tabs.tropes', pageKey: 'tropes', creatable: true },
  { type: 'authors', labelKey: 'tabs.authors', pageKey: 'authors', creatable: true },
  {
    type: 'publishers',
    labelKey: 'tabs.publishers',
    pageKey: 'publishers',
    creatable: true,
  },
  {
    type: 'countries',
    labelKey: 'tabs.countries',
    pageKey: 'countries',
    creatable: true,
  },
  {
    type: 'translators',
    labelKey: 'tabs.translators',
    pageKey: 'translators',
    creatable: true,
  },
  {
    type: 'content-formats',
    labelKey: 'tabs.contentFormats',
    pageKey: 'contentFormats',
    creatable: false,
    codeKeyed: true,
  },
  {
    type: 'age-ratings',
    labelKey: 'tabs.ageRatings',
    pageKey: 'ageRatings',
    creatable: false,
    codeKeyed: true,
  },
  { type: 'moods', labelKey: 'tabs.moods', pageKey: 'moods', creatable: true },
]

export const DEFAULT_METADATA_TYPE: MetadataType = 'genres'

export function isMetadataType(value: string): value is MetadataType {
  return METADATA_TABS.some((tab) => tab.type === value)
}

export function getMetadataTabConfig(type: MetadataType): MetadataTabConfig {
  const tab = METADATA_TABS.find((item) => item.type === type)
  if (!tab) {
    throw new Error(`Unknown metadata type: ${type}`)
  }
  return tab
}
