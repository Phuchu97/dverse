import { createFileRoute } from '@tanstack/react-router'
import { SystemServiceLinksPage } from '@/features/system'

export const Route = createFileRoute('/_authenticated/system/service-links')({
  component: SystemServiceLinksPage,
})
