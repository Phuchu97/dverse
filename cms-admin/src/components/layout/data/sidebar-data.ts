import {
  BookOpen,
  Building2,
  FileText,
  LayoutDashboard,
  Settings,
  Shield,
  Smartphone,
  UserCog,
  Users,
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'DVERSE Admin',
    email: 'admin@dverse.local',
    avatar: '/avatars/shadcn.jpg',
  },
  teams: [
    {
      name: 'DVERSE CMS',
      logo: Building2,
      plan: 'Phase 1',
    },
  ],
  navGroups: [
    {
      title: 'Content',
      items: [
        { title: 'Dashboard', url: '/', icon: LayoutDashboard },
        { title: 'Content Providers', url: '/content-providers', icon: Building2 },
        { title: 'Series', url: '/series', icon: BookOpen },
        { title: 'Chapters', url: '/chapters', icon: FileText },
        { title: 'App Users', url: '/app-users', icon: Smartphone },
        { title: 'CMS Users', url: '/cms-users', icon: Users },
        { title: 'Roles', url: '/roles', icon: Shield },
      ],
    },
    {
      title: 'System',
      items: [
        {
          title: 'Settings',
          icon: Settings,
          items: [
            { title: 'Profile', url: '/settings', icon: UserCog },
          ],
        },
      ],
    },
  ],
}
