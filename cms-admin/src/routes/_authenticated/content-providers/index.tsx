import { createFileRoute } from '@tanstack/react-router'
import { ContentProviders } from '@/features/content-providers'

export const Route = createFileRoute('/_authenticated/content-providers/')({
  component: ContentProviders,
})
