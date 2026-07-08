import { createFileRoute } from '@tanstack/react-router'
import { LayoutContactPage } from '@/features/layout'

export const Route = createFileRoute('/_authenticated/layout/contact')({
  component: LayoutContactPage,
})
