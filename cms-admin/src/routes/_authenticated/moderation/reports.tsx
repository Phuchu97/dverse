import { createFileRoute } from '@tanstack/react-router'
import { ModerationReportsPage } from '@/features/moderation'

export const Route = createFileRoute('/_authenticated/moderation/reports')({
  component: ModerationReportsPage,
})
