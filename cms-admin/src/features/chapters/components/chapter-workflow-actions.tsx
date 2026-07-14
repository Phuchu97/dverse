import { useAuthStore } from '@/stores/auth-store'
import type { Chapter } from '@/lib/api'
import { Button } from '@/components/ui/button'
import {
  getActionLabel,
  getPermittedActions,
  type ChapterWorkflowAction,
} from '../lib/chapter-workflow'

type Props = {
  chapter: Chapter
  loading?: boolean
  compact?: boolean
  onAction: (action: ChapterWorkflowAction, chapter: Chapter) => void
  onSchedule: (chapter: Chapter) => void
  onReject: (chapter: Chapter) => void
}

export function ChapterWorkflowActions({
  chapter,
  loading,
  compact,
  onAction,
  onSchedule,
  onReject,
}: Props) {
  const permissions = useAuthStore((s) => s.auth.user?.permissions ?? [])
  const actions = getPermittedActions(chapter.status, permissions)

  if (!actions.length) return null

  const handle = (action: ChapterWorkflowAction) => {
    if (action === 'schedule') {
      onSchedule(chapter)
      return
    }
    if (action === 'reject') {
      onReject(chapter)
      return
    }
    onAction(action, chapter)
  }

  return (
    <div
      className={
        compact ? 'flex flex-wrap justify-end gap-1' : 'flex flex-wrap gap-2'
      }
    >
      {actions.map((action) => (
        <Button
          key={action}
          size='sm'
          variant={
            action === 'reject' || action === 'unpublish'
              ? 'ghost'
              : action === 'approve' ||
                  action === 'publish' ||
                  action === 'submit'
                ? 'default'
                : 'outline'
          }
          disabled={loading}
          onClick={() => handle(action)}
        >
          {compact
            ? getActionLabel(action).split(' ')[0]
            : getActionLabel(action)}
        </Button>
      ))}
    </div>
  )
}
