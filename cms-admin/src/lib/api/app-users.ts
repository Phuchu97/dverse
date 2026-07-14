import { cmsApi } from './client'

export type AppUser = {
  id: string
  nickname?: string
  email?: string
  phone?: string
  status: string
  source: string
  createdAt: string
}

export type AppUserListResponse = {
  items: AppUser[]
  total: number
}

export const appUsersApi = {
  list: (filter: {
    status?: string
    search?: string
    page?: number
    perPage?: number
  }) => cmsApi.post<AppUserListResponse>('/app-users/list', filter),
  get: (id: string) => cmsApi.get<AppUser>(`/app-users/${id}`),
  updateStatus: (id: string, status: string) =>
    cmsApi.patch(`/app-users/${id}/status`, { status }),
  ban: (id: string, reason?: string) =>
    cmsApi.post(`/app-users/${id}/ban`, { reason, banType: 'permanent' }),
}
