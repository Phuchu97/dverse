import appUsers from './vi/appUsers.json'
import apps from './vi/apps.json'
import auth from './vi/auth.json'
import chapters from './vi/chapters.json'
import chats from './vi/chats.json'
import cmsUsers from './vi/cmsUsers.json'
import common from './vi/common.json'
import components from './vi/components.json'
import contentProviders from './vi/contentProviders.json'
import dashboard from './vi/dashboard.json'
import errors from './vi/errors.json'
import layout from './vi/layout.json'
import metadata from './vi/metadata.json'
import moderation from './vi/moderation.json'
import roles from './vi/roles.json'
import series from './vi/series.json'
import settings from './vi/settings.json'
import sidebar from './vi/sidebar.json'
import system from './vi/system.json'
import tasks from './vi/tasks.json'
import users from './vi/users.json'
import workflow from './vi/workflow.json'

export const viResources = {
  common,
  sidebar,
  auth,
  errors,
  dashboard,
  roles,
  workflow,
  contentProviders,
  appUsers,
  cmsUsers,
  series,
  chapters,
  metadata,
  layout,
  moderation,
  settings,
  system,
  components,
  tasks,
  users,
  chats,
  apps,
} as const
