import { createFileRoute } from '@tanstack/react-router'
import { LayoutFaqPage } from '@/features/layout'

export const Route = createFileRoute('/_authenticated/layout/faq')({
  component: LayoutFaqPage,
})
