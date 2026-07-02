import { createFileRoute } from '@tanstack/react-router'
import { AppUsers } from '@/features/app-users'

export const Route = createFileRoute('/_authenticated/app-users/')({
  component: AppUsers,
})
