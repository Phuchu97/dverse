import { createFileRoute } from '@tanstack/react-router'
import { ChapterDetail } from '@/features/chapters/chapter-detail'

export const Route = createFileRoute('/_authenticated/chapters/$chapterId')({
  component: function ChapterDetailRoute() {
    const { chapterId } = Route.useParams()
    return <ChapterDetail chapterId={chapterId} />
  },
})
