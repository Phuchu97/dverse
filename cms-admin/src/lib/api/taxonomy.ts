import { cmsApi } from './client'

export type TaxonomyItem = {
  id: string
  name: string
  slug?: string
}

export const taxonomyApi = {
  listGenres: () => cmsApi.get<TaxonomyItem[]>('/genres'),
  listTropes: () => cmsApi.get<TaxonomyItem[]>('/tropes'),
  listMoods: () => cmsApi.get<TaxonomyItem[]>('/moods'),
}
