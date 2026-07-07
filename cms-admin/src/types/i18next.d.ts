import type common from '@/locales/vi/common.json'
import type sidebar from '@/locales/vi/sidebar.json'
import type auth from '@/locales/vi/auth.json'
import type errors from '@/locales/vi/errors.json'
import type dashboard from '@/locales/vi/dashboard.json'
import type roles from '@/locales/vi/roles.json'
import type workflow from '@/locales/vi/workflow.json'
import type contentProviders from '@/locales/vi/contentProviders.json'
import type appUsers from '@/locales/vi/appUsers.json'
import type cmsUsers from '@/locales/vi/cmsUsers.json'
import type series from '@/locales/vi/series.json'
import type chapters from '@/locales/vi/chapters.json'
import type settings from '@/locales/vi/settings.json'
import type components from '@/locales/vi/components.json'
import type tasks from '@/locales/vi/tasks.json'
import type users from '@/locales/vi/users.json'
import type chats from '@/locales/vi/chats.json'
import type apps from '@/locales/vi/apps.json'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common'
    resources: {
      common: typeof common
      sidebar: typeof sidebar
      auth: typeof auth
      errors: typeof errors
      dashboard: typeof dashboard
      roles: typeof roles
      workflow: typeof workflow
      contentProviders: typeof contentProviders
      appUsers: typeof appUsers
      cmsUsers: typeof cmsUsers
      series: typeof series
      chapters: typeof chapters
      settings: typeof settings
      components: typeof components
      tasks: typeof tasks
      users: typeof users
      chats: typeof chats
      apps: typeof apps
    }
  }
}
