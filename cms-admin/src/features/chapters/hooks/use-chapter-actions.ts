import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { chaptersApi } from '@/lib/api'
import i18n from '@/lib/i18n'
import type { ChapterWorkflowAction } from '../lib/chapter-workflow'

type Options = {
  chapterId: string
  onSuccess?: () => void
}

function t(key: string) {
  return (i18n.t as (k: string) => string)(key)
}

export function useChapterActions({ chapterId, onSuccess }: Options) {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: ({
      action,
      payload,
    }: {
      action: ChapterWorkflowAction
      payload?: string
    }) => {
      switch (action) {
        case 'submit':
          return chaptersApi.submit(chapterId)
        case 'approve':
          return chaptersApi.approve(chapterId)
        case 'reject':
          return chaptersApi.reject(chapterId, payload)
        case 'publish':
          return chaptersApi.publish(chapterId)
        case 'unpublish':
          return chaptersApi.unpublish(chapterId)
        case 'schedule':
          return chaptersApi.schedule(chapterId, payload!)
        case 'unschedule':
          return chaptersApi.unschedule(chapterId)
        default:
          return Promise.reject(new Error('Unknown action'))
      }
    },
    onSuccess: (_, { action }) => {
      queryClient.invalidateQueries({ queryKey: ['chapter', chapterId] })
      queryClient.invalidateQueries({ queryKey: ['chapters'] })
      queryClient.invalidateQueries({ queryKey: ['chapters-global'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-pending'] })
      queryClient.invalidateQueries({
        queryKey: ['chapter-approval-logs', chapterId],
      })
      toast.success(t(`chapters:actionSuccess.${action}`))
      onSuccess?.()
    },
    onError: (error: unknown) => {
      const message =
        error && typeof error === 'object' && 'response' in error
          ? (error as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : undefined
      toast.error(message ?? t('chapters:toast.statusUpdateFailed'))
    },
  })

  return mutation
}
