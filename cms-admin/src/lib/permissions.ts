import { useAuthStore } from '@/stores/auth-store'
import type { NavGroup, NavItem, SidebarData } from '@/components/layout/types'

export function getAuthPermissions(): string[] {
  return useAuthStore.getState().auth.user?.permissions ?? []
}

export function hasPermission(permissions: string[], code: string): boolean {
  return permissions.includes(code)
}

export function hasAnyPermission(
  permissions: string[],
  codes: string[]
): boolean {
  return codes.some((code) => hasPermission(permissions, code))
}

export function userHasPermission(code: string): boolean {
  return hasPermission(getAuthPermissions(), code)
}

export function userHasAnyPermission(codes: string[]): boolean {
  return hasAnyPermission(getAuthPermissions(), codes)
}

/** Minimum permission(s) required to access a CMS route by pathname. */
export function getRoutePermission(pathname: string): string | string[] | null {
  if (pathname === '/') {
    return ['analytics.view', 'analytics.view_own_cp']
  }

  if (pathname.startsWith('/settings') || pathname.startsWith('/errors')) {
    return null
  }

  if (pathname.startsWith('/metadata')) {
    return 'metadata.view'
  }

  if (pathname.startsWith('/layout')) {
    return 'layout.view'
  }

  if (pathname.startsWith('/moderation')) {
    return 'moderation.view'
  }

  if (pathname.startsWith('/system/notifications')) {
    return 'notification.view'
  }

  if (pathname.startsWith('/system/cache')) {
    return 'system.cache'
  }

  if (pathname.startsWith('/system')) {
    return 'system.view'
  }

  if (pathname.startsWith('/content-providers')) {
    return 'cp_management.view'
  }

  const seriesChapterNew = /^\/series\/[^/]+\/chapters\/new\/?$/.test(pathname)
  if (seriesChapterNew) {
    return 'chapter.upload'
  }

  const seriesChapters = /^\/series\/[^/]+\/chapters\/?$/.test(pathname)
  if (seriesChapters) {
    return 'chapter.view'
  }

  const seriesEdit = /^\/series\/[^/]+\/edit\/?$/.test(pathname)
  if (seriesEdit) {
    return 'series.edit'
  }

  if (pathname.startsWith('/series')) {
    return 'series.view'
  }

  if (pathname.startsWith('/chapters')) {
    return 'chapter.view'
  }

  if (pathname.startsWith('/app-users')) {
    return 'user.view'
  }

  if (pathname.startsWith('/cms-users') || pathname.startsWith('/roles')) {
    return 'cms_user.view'
  }

  return null
}

export function canAccessRoute(
  pathname: string,
  permissions: string[]
): boolean {
  const required = getRoutePermission(pathname)
  if (!required) return true
  if (Array.isArray(required)) {
    return hasAnyPermission(permissions, required)
  }
  return hasPermission(permissions, required)
}

function navItemAllowed(item: NavItem, permissions: string[]): boolean {
  if ('url' in item && item.url) {
    const required = item.permission ?? getRoutePermission(String(item.url))
    if (!required) return true
    if (Array.isArray(required)) {
      return hasAnyPermission(permissions, required)
    }
    return hasPermission(permissions, required)
  }

  if ('items' in item && item.items) {
    return item.items.some((sub) => {
      const required = sub.permission ?? getRoutePermission(String(sub.url))
      if (!required) return true
      if (Array.isArray(required)) {
        return hasAnyPermission(permissions, required)
      }
      return hasPermission(permissions, required)
    })
  }

  return true
}

function filterNavItem(item: NavItem, permissions: string[]): NavItem | null {
  if ('url' in item && item.url) {
    return navItemAllowed(item, permissions) ? item : null
  }

  if ('items' in item && item.items) {
    const items = item.items.filter((sub) => {
      const required = sub.permission ?? getRoutePermission(String(sub.url))
      if (!required) return true
      if (Array.isArray(required)) {
        return hasAnyPermission(permissions, required)
      }
      return hasPermission(permissions, required)
    })
    if (!items.length) return null
    return { ...item, items }
  }

  return item
}

export function filterSidebarData(
  data: SidebarData,
  permissions: string[]
): SidebarData {
  const navGroups = data.navGroups
    .map((group) => {
      const items = group.items
        .map((item) => filterNavItem(item, permissions))
        .filter((item): item is NavItem => item !== null)
      if (!items.length) return null
      return { ...group, items } satisfies NavGroup
    })
    .filter((group): group is NavGroup => group !== null)

  return { ...data, navGroups }
}
