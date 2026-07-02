import { createFileRoute } from '@tanstack/react-router'
import { CmsUsers } from '@/features/cms-users'

export const Route = createFileRoute('/_authenticated/cms-users/')({
  component: CmsUsers,
})
