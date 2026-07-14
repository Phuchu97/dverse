import { createFileRoute } from '@tanstack/react-router'
import { Chapters } from '@/features/chapters'

export const Route = createFileRoute(
  '/_authenticated/series/$seriesId/chapters/'
)({
  component: Chapters,
})
