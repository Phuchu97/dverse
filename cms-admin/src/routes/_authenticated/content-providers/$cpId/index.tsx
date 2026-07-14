import { createFileRoute } from '@tanstack/react-router'
import { CPDetail } from '@/features/content-providers/components/cp-detail'

export const Route = createFileRoute(
  '/_authenticated/content-providers/$cpId/'
)({
  component: () => {
    const { cpId } = Route.useParams()
    return <CPDetail cpId={cpId} />
  },
})
