import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/stores/auth-store'
import type { Chapter } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { StatusPill } from '@/components/cms/status-pill'
import {
  formatChapterDate,
  getActionLabel,
  getChapterWorkflowSteps,
  getPermittedActions,
  getWorkflowStepIndex,
  type ChapterWorkflowAction,
} from '../lib/chapter-workflow'

type Props = {
  chapter: Chapter
  loading?: boolean
  onAction: (action: ChapterWorkflowAction) => void
  onSchedule: () => void
  onReject: () => void
  showSave?: boolean
  saveDisabled?: boolean
  savePending?: boolean
  onSave?: () => void
}

export function ChapterWorkflowPanel({
  chapter,
  loading,
  onAction,
  onSchedule,
  onReject,
  showSave,
  saveDisabled,
  savePending,
  onSave,
}: Props) {
  const { t: tc } = useTranslation('common')
  const { t } = useTranslation('chapters', {
    keyPrefix: 'detail.workflowPanel',
  })
  const { t: tw } = useTranslation('workflow', { keyPrefix: 'steps' })
  const permissions = useAuthStore((s) => s.auth.user?.permissions ?? [])
  const workflowSteps = getChapterWorkflowSteps()
  const currentStep = getWorkflowStepIndex(chapter.status)
  const actions = getPermittedActions(chapter.status, permissions)

  const handleAction = (action: ChapterWorkflowAction) => {
    if (action === 'schedule') {
      onSchedule()
      return
    }
    if (action === 'reject') {
      onReject()
      return
    }
    onAction(action)
  }

  return (
    <section className='grid gap-6'>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div>
          <p className='mb-2 text-[10px] font-medium tracking-[0.2em] text-muted-foreground uppercase'>
            {t('eyebrow')}
          </p>
          <div className='flex flex-wrap items-center gap-2'>
            <StatusPill status={chapter.status} />
            {chapter.status === 'scheduled' && chapter.scheduledAt && (
              <span className='text-xs text-muted-foreground'>
                {t('goesLive', {
                  date: formatChapterDate(chapter.scheduledAt),
                })}
              </span>
            )}
            {chapter.publishedAt && chapter.status === 'published' && (
              <span className='text-xs text-muted-foreground'>
                {t('publishedAt', {
                  date: formatChapterDate(chapter.publishedAt),
                })}
              </span>
            )}
          </div>
        </div>
        <div className='flex flex-wrap gap-2'>
          {showSave && (
            <Button
              size='sm'
              variant='secondary'
              className='transition-[transform,opacity] duration-300 active:scale-[0.98]'
              disabled={saveDisabled || savePending || loading}
              onClick={onSave}
            >
              {savePending ? tc('saving') : tc('saveChanges')}
            </Button>
          )}
          {actions.map((action) => (
            <Button
              key={action}
              size='sm'
              variant={
                action === 'reject' || action === 'unpublish'
                  ? 'outline'
                  : action === 'submit' ||
                      action === 'publish' ||
                      action === 'approve'
                    ? 'default'
                    : 'outline'
              }
              disabled={loading}
              onClick={() => handleAction(action)}
            >
              {getActionLabel(action)}
            </Button>
          ))}
        </div>
      </div>

      <ol className='grid gap-3 sm:grid-cols-4'>
        {workflowSteps.map((step, index) => {
          const isComplete = index < currentStep
          const isCurrent = index === currentStep
          const isScheduledBranch =
            step.key === 'live' && chapter.status === 'scheduled'

          return (
            <li
              key={step.key}
              className={cn(
                'rounded-xl px-4 py-3 transition-colors',
                isCurrent && 'bg-primary/7 ring-1 ring-primary/35',
                isComplete && !isCurrent && 'bg-muted/25 ring-1 ring-border/40',
                !isComplete &&
                  !isCurrent &&
                  'bg-muted/10 opacity-70 ring-1 ring-border/20'
              )}
            >
              <div className='mb-1 flex items-center gap-2'>
                <span
                  className={cn(
                    'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums',
                    isCurrent && 'bg-primary text-primary-foreground',
                    isComplete &&
                      !isCurrent &&
                      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
                    !isComplete &&
                      !isCurrent &&
                      'bg-muted text-muted-foreground'
                  )}
                >
                  {isComplete && !isCurrent ? '✓' : index + 1}
                </span>
                <span className='text-sm font-medium'>{step.label}</span>
              </div>
              <p className='text-xs leading-relaxed text-muted-foreground'>
                {isScheduledBranch ? tw('scheduledBranch') : step.hint}
              </p>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
