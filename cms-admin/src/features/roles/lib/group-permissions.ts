import type { Permission } from '@/lib/api/roles'

const MODULE_ORDER = [
  'cp_management',
  'metadata',
  'layout',
  'moderation',
  'series',
  'chapter',
  'user',
  'cms_user',
  'analytics',
] as const

export type PermissionGroup = {
  module: string
  items: Permission[]
}

export function groupPermissionsByModule(
  permissions: Permission[]
): PermissionGroup[] {
  const byModule = new Map<string, Permission[]>()

  for (const permission of permissions) {
    const items = byModule.get(permission.module) ?? []
    items.push(permission)
    byModule.set(permission.module, items)
  }

  const ordered: PermissionGroup[] = MODULE_ORDER.filter((module) =>
    byModule.has(module)
  ).map((module) => ({
    module,
    items: byModule.get(module) ?? [],
  }))

  for (const [module, items] of byModule) {
    if (!MODULE_ORDER.includes(module as (typeof MODULE_ORDER)[number])) {
      ordered.push({ module, items })
    }
  }

  return ordered
}
