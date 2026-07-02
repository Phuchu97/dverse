import { createFileRoute } from '@tanstack/react-router'
import { GlobalChapters } from '@/features/chapters/global-chapters'

export const Route = createFileRoute('/_authenticated/chapters/')({
  component: GlobalChapters,
})
