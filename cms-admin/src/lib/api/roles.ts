import { cmsApi } from './client'

export type Role = {
  id: string
  name: string
  isCustom: boolean
}

export type Permission = {
  id: string
  code: string
  module: string
  description?: string
}

export const rolesApi = {
  list: () => cmsApi.get<Role[]>('/roles'),
  create: (name: string) => cmsApi.post<Role>('/roles', { name }),
  update: (id: string, name: string) =>
    cmsApi.put<Role>(`/roles/${id}`, { name }),
  delete: (id: string) => cmsApi.delete(`/roles/${id}`),
  listPermissions: () => cmsApi.get<Permission[]>('/permissions'),
  permissionsMatrix: () =>
    cmsApi.get<Record<string, string[]>>('/roles/permissions-matrix'),
  setPermissions: (roleId: string, permissionIds: string[]) =>
    cmsApi.put(`/roles/${roleId}/permissions`, { permissionIds }),
}
