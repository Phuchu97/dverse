import i18n from '@/lib/i18n'

export type ChapterStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'hidden'

export type ChapterWorkflowAction =
  | 'submit'
  | 'approve'
  | 'reject'
  | 'publish'
  | 'schedule'
  | 'unschedule'
  | 'unpublish'

const WORKFLOW_STEP_KEYS = [
  'draft',
  'pending_review',
  'approved',
  'live',
] as const

function tw(key: string, defaultValue?: string) {
  return (i18n.t as (k: string, o?: { defaultValue?: string }) => string)(
    key,
    defaultValue ? { defaultValue } : undefined
  )
}

export function getChapterWorkflowSteps() {
  return WORKFLOW_STEP_KEYS.map((key) => ({
    key,
    label: tw(`workflow:steps.${key}.label`),
    hint: tw(`workflow:steps.${key}.hint`),
  }))
}

/** @deprecated Use getChapterWorkflowSteps() at render time */
export function getChapterWorkflowStepsDeprecated() {
  return getChapterWorkflowSteps()
}

export function getChapterStatusLabel(status: string) {
  return tw(`workflow:status.${status}`, status.replace(/_/g, ' '))
}

export function getWorkflowStepIndex(status: string): number {
  switch (status) {
    case 'draft':
      return 0
    case 'pending_review':
      return 1
    case 'approved':
      return 2
    case 'scheduled':
    case 'published':
    case 'hidden':
      return 3
    default:
      return 0
  }
}

export function canEditChapterContent(status: string): boolean {
  return !['published', 'scheduled'].includes(status)
}

export function canBulkPublish(status: string): boolean {
  return ['draft', 'pending_review', 'approved', 'scheduled'].includes(status)
}

export function getAvailableActions(status: string): ChapterWorkflowAction[] {
  switch (status as ChapterStatus) {
    case 'draft':
      return ['submit']
    case 'pending_review':
      return ['approve', 'reject']
    case 'approved':
      return ['publish', 'schedule']
    case 'scheduled':
      return ['unschedule', 'publish']
    case 'published':
      return ['unpublish']
    case 'hidden':
      return ['publish']
    default:
      return []
  }
}

export function getActionLabel(action: ChapterWorkflowAction): string {
  return tw(`workflow:actions.${action}`)
}

/** @deprecated Use getActionLabel() */
export const ACTION_LABELS: Record<ChapterWorkflowAction, string> = {
  submit: getActionLabel('submit'),
  approve: getActionLabel('approve'),
  reject: getActionLabel('reject'),
  publish: getActionLabel('publish'),
  schedule: getActionLabel('schedule'),
  unschedule: getActionLabel('unschedule'),
  unpublish: getActionLabel('unpublish'),
}

export const CHAPTER_ACTION_PERMISSIONS: Record<ChapterWorkflowAction, string> =
  {
    submit: 'chapter.edit',
    approve: 'chapter.approve',
    reject: 'chapter.approve',
    publish: 'chapter.publish',
    schedule: 'chapter.schedule',
    unschedule: 'chapter.schedule',
    unpublish: 'chapter.publish',
  }

export function getPermittedActions(
  status: string,
  permissions: string[]
): ChapterWorkflowAction[] {
  return getAvailableActions(status).filter((action) =>
    permissions.includes(CHAPTER_ACTION_PERMISSIONS[action])
  )
}

export function formatChapterDate(value?: string) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
