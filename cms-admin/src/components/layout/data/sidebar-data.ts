import {
  BarChart3,
  BookOpen,
  Building2,
  FileText,
  Settings,
  Shield,
  Smartphone,
  UserCog,
  Users,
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
        icon?: React.ElementType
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
      { titleKey: 'nav.dashboard', url: '/', icon: BarChart3 },
      {
        titleKey: 'nav.contentProviders',
        url: '/content-providers',
        icon: Building2,
      },
      { titleKey: 'nav.series', url: '/series', icon: BookOpen },
      { titleKey: 'nav.chapters', url: '/chapters', icon: FileText },
      { titleKey: 'nav.appUsers', url: '/app-users', icon: Smartphone },
      { titleKey: 'nav.cmsUsers', url: '/cms-users', icon: Users },
      { titleKey: 'nav.roles', url: '/roles', icon: Shield },
    ],
  },
  {
    titleKey: 'groups.system',
    items: [
      {
        titleKey: 'nav.settings',
        icon: Settings,
        items: [
          { titleKey: 'nav.profile', url: '/settings', icon: UserCog },
        ],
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
