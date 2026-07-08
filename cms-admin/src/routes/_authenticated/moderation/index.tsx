import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/moderation/')({
  beforeLoad: () => {
    throw redirect({ to: '/moderation/reports' })
  },
})
