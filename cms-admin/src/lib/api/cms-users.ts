import { cmsApi } from './client'

export type CmsUser = {
  id: string
  name: string
  email: string
  roleId: string
  status: string
  role?: { id: string; name: string }
  createdAt: string
}

export const cmsUsersApi = {
  list: () => cmsApi.get<CmsUser[]>('/users'),
  create: (data: {
    name: string
    email: string
    password: string
    roleId: string
    status?: string
  }) => cmsApi.post<CmsUser>('/users', data),
  update: (id: string, data: Partial<CmsUser & { password?: string }>) =>
    cmsApi.put<CmsUser>(`/users/${id}`, data),
  patchStatus: (id: string, status: string) =>
    cmsApi.patch(`/users/${id}/status`, { status }),
  resetPassword: (id: string, password: string) =>
    cmsApi.post(`/users/${id}/reset-password`, { password }),
  getCPAssignments: (id: string) =>
    cmsApi.get<{ cpIds: string[] }>(`/users/${id}/cp-assignments`),
  setCPAssignments: (id: string, cpIds: string[]) =>
    cmsApi.put(`/users/${id}/cp-assignments`, { cpIds }),
}
