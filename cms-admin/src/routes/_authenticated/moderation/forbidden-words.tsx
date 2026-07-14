import { createFileRoute } from '@tanstack/react-router'
import { ModerationForbiddenWordsPage } from '@/features/moderation'

export const Route = createFileRoute(
  '/_authenticated/moderation/forbidden-words'
)({
  component: ModerationForbiddenWordsPage,
})
