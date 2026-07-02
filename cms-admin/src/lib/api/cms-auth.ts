import { cmsApi } from './client'

export type CmsAuthUser = {
  id: string
  name: string
  email: string
  role: string
  permissions: string[]
  cpIds: string[]
  exp?: number
}

export type LoginResponse = {
  accessToken: string
  user: CmsAuthUser
}

export const cmsAuthApi = {
  login: (email: string, password: string) =>
    cmsApi.post<LoginResponse>('/auth/login', { email, password }),
  logout: () => cmsApi.post('/auth/logout'),
  logoutAll: () => cmsApi.post('/auth/logout-all'),
  me: () => cmsApi.get<CmsAuthUser>('/auth/me'),
}
