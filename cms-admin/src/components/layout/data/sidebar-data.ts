import {
  BarChart3,
  BookOpen,
  Building2,
  FileText,
  LayoutTemplate,
  Shield,
  ShieldBan,
  Smartphone,
  Tags,
  UserCog,
  Users,
  Wrench,
} from 'lucide-react'
import { Logo } from '@/assets/logo'
import { type SidebarData } from '../types'

type NavItemConfig =
  | {
      titleKey: string
      url: string
      icon?: React.ElementType
      badge?: string
      permission?: string | string[]
      items?: never
    }
  | {
      titleKey: string
      icon?: React.ElementType
      badge?: string
      permission?: string | string[]
      url?: never
      items: {
        titleKey: string
        url: string
        badge?: string
        permission?: string | string[]
      }[]
    }

export type SidebarNavGroupConfig = {
  titleKey: string
  items: NavItemConfig[]
}

export const sidebarNavConfig: SidebarNavGroupConfig[] = [
  {
    titleKey: 'groups.content',
    items: [
      {
        titleKey: 'nav.dashboard',
        url: '/',
        icon: BarChart3,
        permission: ['analytics.view', 'analytics.view_own_cp'],
      },
      {
        titleKey: 'nav.contentProviders',
        url: '/content-providers',
        icon: Building2,
      },
      { titleKey: 'nav.series', url: '/series', icon: BookOpen },
      { titleKey: 'nav.chapters', url: '/chapters', icon: FileText },
      {
        titleKey: 'nav.contentConfig',
        icon: Tags,
        permission: 'metadata.view',
        items: [
          {
            titleKey: 'nav.contentConfigGenres',
            url: '/metadata/genres',
            permission: 'metadata.view',
          },
          {
            titleKey: 'nav.contentConfigTropes',
            url: '/metadata/tropes',
            permission: 'metadata.view',
          },
          {
            titleKey: 'nav.contentConfigAuthors',
            url: '/metadata/authors',
            permission: 'metadata.view',
          },
          {
            titleKey: 'nav.contentConfigPublishers',
            url: '/metadata/publishers',
            permission: 'metadata.view',
          },
          {
            titleKey: 'nav.contentConfigCountries',
            url: '/metadata/countries',
            permission: 'metadata.view',
          },
          {
            titleKey: 'nav.contentConfigTranslators',
            url: '/metadata/translators',
            permission: 'metadata.view',
          },
          {
            titleKey: 'nav.contentConfigContentFormats',
            url: '/metadata/content-formats',
            permission: 'metadata.view',
          },
          {
            titleKey: 'nav.contentConfigAgeRatings',
            url: '/metadata/age-ratings',
            permission: 'metadata.view',
          },
          {
            titleKey: 'nav.contentConfigMoods',
            url: '/metadata/moods',
            permission: 'metadata.view',
          },
        ],
      },
    ],
  },
  {
    titleKey: 'groups.system',
    items: [
      {
        titleKey: 'nav.layout',
        icon: LayoutTemplate,
        permission: 'layout.view',
        items: [
          {
            titleKey: 'nav.layoutBanners',
            url: '/layout/banners',
            permission: 'layout.view',
          },
          {
            titleKey: 'nav.layoutInfoPages',
            url: '/layout/info-pages',
            permission: 'layout.view',
          },
          {
            titleKey: 'nav.layoutFaq',
            url: '/layout/faq',
            permission: 'layout.view',
          },
          {
            titleKey: 'nav.layoutContact',
            url: '/layout/contact',
            permission: 'layout.view',
          },
        ],
      },
      {
        titleKey: 'nav.moderation',
        icon: ShieldBan,
        permission: 'moderation.view',
        items: [
          {
            titleKey: 'nav.moderationReports',
            url: '/moderation/reports',
            permission: 'moderation.view',
          },
          {
            titleKey: 'nav.moderationForbiddenWords',
            url: '/moderation/forbidden-words',
            permission: 'moderation.view',
          },
        ],
      },
      {
        titleKey: 'nav.appUsers',
        url: '/app-users',
        icon: Smartphone,
        permission: 'user.view',
      },
      {
        titleKey: 'nav.cmsUsers',
        url: '/cms-users',
        icon: Users,
        permission: 'cms_user.view',
      },
      {
        titleKey: 'nav.roles',
        url: '/roles',
        icon: Shield,
        permission: 'cms_user.view',
      },
      {
        titleKey: 'nav.systemConfig',
        icon: Wrench,
        permission: ['system.view', 'notification.view'],
        items: [
          {
            titleKey: 'nav.systemNotifications',
            url: '/system/notifications',
            permission: 'notification.view',
          },
          {
            titleKey: 'nav.systemNotificationRules',
            url: '/system/notification-rules',
            permission: 'system.view',
          },
          {
            titleKey: 'nav.systemCache',
            url: '/system/cache',
            permission: 'system.cache',
          },
          {
            titleKey: 'nav.systemServiceLinks',
            url: '/system/service-links',
            permission: 'system.view',
          },
          {
            titleKey: 'nav.systemAppConfig',
            url: '/system/app-config',
            permission: 'system.view',
          },
        ],
      },
    ],
  },
  {
    titleKey: 'groups.settings',
    items: [
      {
        titleKey: 'nav.settingsAccount',
        url: '/settings',
        icon: UserCog,
      },
    ],
  },
]

export const sidebarStaticData: Pick<SidebarData, 'user' | 'teams'> = {
  user: {
    name: 'DVERSE Admin',
    email: 'admin@dverse.local',
    avatar: '/avatars/shadcn.jpg',
  },
  teams: [
    {
      name: 'DVERSE CMS',
      logo: Logo,
      plan: 'Phase 1',
    },
  ],
}
