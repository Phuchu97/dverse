import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { NavGroup, NavItem, SidebarData } from '@/components/layout/types'
import {
  sidebarNavConfig,
  sidebarStaticData,
  type SidebarNavGroupConfig,
} from '@/components/layout/data/sidebar-data'

function translateNavGroup(
  group: SidebarNavGroupConfig,
  t: (key: string) => string
): NavGroup {
  const items: NavItem[] = group.items.map((item) => {
    if ('url' in item && item.url) {
      return {
        title: t(item.titleKey),
        url: item.url,
        icon: item.icon,
        badge: item.badge,
        permission: item.permission,
      }
    }

    if ('items' in item && item.items) {
      return {
        title: t(item.titleKey),
        icon: item.icon,
        badge: item.badge,
        permission: item.permission,
        items: item.items.map((sub) => ({
          title: t(sub.titleKey),
          url: sub.url,
          icon: sub.icon,
          badge: sub.badge,
          permission: sub.permission,
        })),
      }
    }

    throw new Error('Invalid sidebar nav item config')
  })

  return {
    title: t(group.titleKey),
    items,
  }
}

export function useSidebarData(): SidebarData {
  const { t } = useTranslation('sidebar')
  const translate = (key: string) => t(key as never)

  return useMemo(
    () => ({
      ...sidebarStaticData,
      navGroups: sidebarNavConfig.map((group) =>
        translateNavGroup(group, translate)
      ),
    }),
    [t]
  )
}
