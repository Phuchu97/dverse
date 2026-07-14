import { cmsApi } from './client'

export type Banner = {
  id: string
  title: string
  subtitle?: string
  imageUrl: string
  linkType: 'external' | 'series'
  linkUrl?: string
  seriesId?: string
  position: string
  platform: string
  sortOrder: number
  startsAt?: string
  endsAt?: string
  isVisible: boolean
  createdAt: string
  updatedAt?: string
}

export type InfoPageSection = {
  heading?: string
  body: string
}

export type InfoPage = {
  slug: string
  title: string
  eyebrow?: string
  intro?: string
  sections: InfoPageSection[]
  isVisible: boolean
  updatedAt: string
}

export type FaqItem = {
  id: string
  question: string
  answer: string
  sortOrder: number
  isVisible: boolean
  createdAt: string
  updatedAt?: string
}

export type ContactSettings = {
  id: string
  supportEmail?: string
  hotline?: string
  address?: string
  formEnabled: boolean
  formIntro?: string
  formSuccessMessage?: string
  updatedAt: string
}

export type ContactMessage = {
  id: string
  name: string
  email?: string
  phone?: string
  subject?: string
  message: string
  status: string
  createdAt: string
}

export const layoutApi = {
  listBanners: (params?: {
    search?: string
    page?: number
    perPage?: number
  }) =>
    cmsApi.get<{
      items: Banner[]
      total: number
      page: number
      perPage: number
    }>('/banners', { params }),

  createBanner: (data: Partial<Banner>) =>
    cmsApi.post<Banner>('/banners', data),
  updateBanner: (id: string, data: Partial<Banner>) =>
    cmsApi.put<Banner>(`/banners/${id}`, data),
  setBannerVisibility: (id: string, isVisible: boolean) =>
    cmsApi.patch(`/banners/${id}/visibility`, { isVisible }),
  reorderBanners: (bannerIds: string[]) =>
    cmsApi.put('/banners/reorder', { bannerIds }),
  removeBanner: (id: string) => cmsApi.delete(`/banners/${id}`),

  listInfoPages: () => cmsApi.get<{ items: InfoPage[] }>('/info-pages'),
  getInfoPage: (slug: string) => cmsApi.get<InfoPage>(`/info-pages/${slug}`),
  updateInfoPage: (slug: string, data: Partial<InfoPage>) =>
    cmsApi.put<InfoPage>(`/info-pages/${slug}`, data),

  listFaq: (params?: { search?: string; page?: number; perPage?: number }) =>
    cmsApi.get<{
      items: FaqItem[]
      total: number
      page: number
      perPage: number
    }>('/faq', { params }),
  createFaq: (data: { question: string; answer: string }) =>
    cmsApi.post<FaqItem>('/faq', data),
  updateFaq: (id: string, data: { question: string; answer: string }) =>
    cmsApi.put<FaqItem>(`/faq/${id}`, data),
  setFaqVisibility: (id: string, isVisible: boolean) =>
    cmsApi.patch(`/faq/${id}/visibility`, { isVisible }),
  reorderFaq: (faqIds: string[]) => cmsApi.put('/faq/reorder', { faqIds }),
  removeFaq: (id: string) => cmsApi.delete(`/faq/${id}`),

  getContactSettings: () => cmsApi.get<ContactSettings>('/contact-settings'),
  updateContactSettings: (data: Partial<ContactSettings>) =>
    cmsApi.put<ContactSettings>('/contact-settings', data),
  listContactMessages: (params?: { page?: number; perPage?: number }) =>
    cmsApi.get<{ items: ContactMessage[]; total: number }>(
      '/contact-messages',
      { params }
    ),
  patchContactMessage: (id: string, status: string) =>
    cmsApi.patch(`/contact-messages/${id}`, { status }),
}
