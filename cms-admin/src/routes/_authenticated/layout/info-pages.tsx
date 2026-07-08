import { createFileRoute } from '@tanstack/react-router'
import { LayoutInfoPagesPage } from '@/features/layout'

export const Route = createFileRoute('/_authenticated/layout/info-pages')({
  component: LayoutInfoPagesPage,
})
