import { createFileRoute } from '@tanstack/react-router'
import { SystemNotificationRulesPage } from '@/features/system'

export const Route = createFileRoute(
  '/_authenticated/system/notification-rules'
)({
  component: SystemNotificationRulesPage,
})
