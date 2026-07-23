import { createFileRoute } from '@tanstack/react-router'
import { SystemNotificationsPage } from '@/features/system'

export const Route = createFileRoute('/_authenticated/system/notifications')({
  component: SystemNotificationsPage,
})
