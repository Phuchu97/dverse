import { createFileRoute } from '@tanstack/react-router'
import { LayoutBannersPage } from '@/features/layout'

export const Route = createFileRoute('/_authenticated/layout/banners')({
  component: LayoutBannersPage,
})
