import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { ChapterCreate } from '@/features/chapters/chapter-create'

const searchSchema = z.object({
  chapterId: z.string().optional(),
})

export const Route = createFileRoute(
  '/_authenticated/series/$seriesId/chapters/new'
)({
  validateSearch: searchSchema,
  component: RouteComponent,
})

function RouteComponent() {
  const { seriesId } = Route.useParams()
  const { chapterId } = Route.useSearch()
  return <ChapterCreate seriesId={seriesId} existingChapterId={chapterId} />
}
