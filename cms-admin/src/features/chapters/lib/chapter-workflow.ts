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

export const CHAPTER_WORKFLOW_STEPS = [
  { key: 'draft', label: 'Draft', hint: 'Upload content and configure metadata' },
  { key: 'pending_review', label: 'In review', hint: 'Waiting for moderator approval' },
  { key: 'approved', label: 'Approved', hint: 'Ready to publish or schedule' },
  { key: 'live', label: 'Live', hint: 'Visible to readers' },
] as const

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  pending_review: 'In review',
  approved: 'Approved',
  scheduled: 'Scheduled',
  published: 'Published',
  hidden: 'Hidden',
}

export function getChapterStatusLabel(status: string) {
  return STATUS_LABELS[status] ?? status.replace(/_/g, ' ')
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

export const ACTION_LABELS: Record<ChapterWorkflowAction, string> = {
  submit: 'Submit for review',
  approve: 'Approve',
  reject: 'Reject',
  publish: 'Publish now',
  schedule: 'Schedule',
  unschedule: 'Unschedule',
  unpublish: 'Unpublish',
}

export const CHAPTER_ACTION_PERMISSIONS: Record<ChapterWorkflowAction, string> = {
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
