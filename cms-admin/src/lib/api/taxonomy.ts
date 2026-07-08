import { metadataApi, type TaxonomyOptions } from './metadata'

export type TaxonomyItem = {
  id: string
  name: string
  slug?: string
}

export const taxonomyApi = {
  listOptions: () => metadataApi.listOptions(),
  listGenres: async () => {
    const res = await metadataApi.listOptions()
    return { data: res.data.genres as TaxonomyItem[] }
  },
  listTropes: async () => {
    const res = await metadataApi.listOptions()
    return { data: res.data.tropes as TaxonomyItem[] }
  },
  listMoods: async () => {
    const res = await metadataApi.listOptions()
    return { data: res.data.moods as TaxonomyItem[] }
  },
  listAll: async () => {
    const res = await metadataApi.listOptions()
    return { data: res.data as TaxonomyOptions }
  },
  listContentFormats: async () => {
    const res = await metadataApi.listOptions()
    return { data: res.data.contentFormats }
  },
  listAgeRatings: async () => {
    const res = await metadataApi.listOptions()
    return { data: res.data.ageRatings }
  },
}
