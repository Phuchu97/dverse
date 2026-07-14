import { useMemo } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Circle,
  CheckCircle,
  AlertCircle,
  Timer,
  HelpCircle,
  CircleOff,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

export const TASK_STATUS_VALUES = [
  'backlog',
  'todo',
  'in progress',
  'done',
  'canceled',
] as const

export const TASK_PRIORITY_VALUES = [
  'low',
  'medium',
  'high',
  'critical',
] as const

export function useTaskLabels() {
  const { t } = useTranslation('tasks', { keyPrefix: 'mutateDrawer.labels' })
  return useMemo(
    () => [
      { value: 'bug', label: t('bug') },
      { value: 'feature', label: t('feature') },
      { value: 'documentation', label: t('documentation') },
    ],
    [t]
  )
}

export function useTaskStatuses() {
  const { t } = useTranslation('tasks', { keyPrefix: 'mutateDrawer.statuses' })
  return useMemo(
    () => [
      { label: t('backlog'), value: 'backlog' as const, icon: HelpCircle },
      { label: t('todo'), value: 'todo' as const, icon: Circle },
      {
        label: t('inProgress'),
        value: 'in progress' as const,
        icon: Timer,
      },
      { label: t('done'), value: 'done' as const, icon: CheckCircle },
      { label: t('canceled'), value: 'canceled' as const, icon: CircleOff },
    ],
    [t]
  )
}

export function useTaskPriorities() {
  const { t } = useTranslation('tasks', {
    keyPrefix: 'mutateDrawer.priorities',
  })
  return useMemo(
    () => [
      { label: t('low'), value: 'low' as const, icon: ArrowDown },
      { label: t('medium'), value: 'medium' as const, icon: ArrowRight },
      { label: t('high'), value: 'high' as const, icon: ArrowUp },
      { label: t('critical'), value: 'critical' as const, icon: AlertCircle },
    ],
    [t]
  )
}
