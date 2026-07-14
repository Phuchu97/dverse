import { cmsApi } from './client'

export type MetadataItem = {
  id: string
  code?: string
  name: string
  slug?: string
  description?: string
  minAge?: number
  sortOrder?: number
  isVisible: boolean
  usageCount: number
  createdAt: string
  updatedAt?: string
}

export type MetadataListResponse = {
  items: MetadataItem[]
  total: number
  page: number
  perPage: number
}

export type MetadataType =
  | 'genres'
  | 'tropes'
  | 'moods'
  | 'authors'
  | 'publishers'
  | 'countries'
  | 'translators'
  | 'content-formats'
  | 'age-ratings'

export type TaxonomyOptions = {
  genres: { id: string; name: string }[]
  tropes: { id: string; name: string }[]
  moods: { id: string; name: string }[]
  authors: MetadataItem[]
  publishers: MetadataItem[]
  countries: MetadataItem[]
  translators: MetadataItem[]
  contentFormats: MetadataItem[]
  ageRatings: MetadataItem[]
}

const codeKeyedTypes = new Set<MetadataType>(['content-formats', 'age-ratings'])

export function metadataIdParam(
  type: MetadataType,
  item: MetadataItem
): string {
  return codeKeyedTypes.has(type) ? (item.code ?? item.id) : item.id
}

function buildListParams(params?: {
  search?: string
  visibleOnly?: boolean
  page?: number
  perPage?: number
}) {
  return {
    search: params?.search,
    visibleOnly: params?.visibleOnly,
    page: params?.page ?? 1,
    perPage: params?.perPage ?? 50,
  }
}

export const metadataApi = {
  list: (
    type: MetadataType,
    params?: {
      search?: string
      visibleOnly?: boolean
      page?: number
      perPage?: number
    }
  ) =>
    cmsApi.get<MetadataListResponse>(`/${type}`, {
      params: buildListParams(params),
    }),

  create: (type: MetadataType, data: { name: string }) =>
    cmsApi.post(`/${type}`, data),

  update: (type: MetadataType, id: string, data: Record<string, unknown>) =>
    cmsApi.put(`/${type}/${encodeURIComponent(id)}`, data),

  setVisibility: (type: MetadataType, id: string, isVisible: boolean) =>
    cmsApi.patch(`/${type}/${encodeURIComponent(id)}/visibility`, {
      isVisible,
    }),

  remove: (type: MetadataType, id: string) =>
    cmsApi.delete(`/${type}/${encodeURIComponent(id)}`),

  listOptions: () => cmsApi.get<TaxonomyOptions>('/taxonomy/options'),
}
