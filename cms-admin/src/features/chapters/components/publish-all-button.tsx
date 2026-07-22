import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { bulkPublishChaptersInSeries } from '@/lib/bulk-publish-chapters'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

type Props = {
  seriesId: string
  totalCount?: number
  publishedCount?: number
  onPublished: () => void
}

export function PublishAllButton({
  seriesId,
  totalCount,
  publishedCount,
  onPublished,
}: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'table' })
  const { t: td } = useTranslation('chapters', { keyPrefix: 'dialogs' })
  const { t: tt } = useTranslation('chapters', { keyPrefix: 'toast' })
  const { t: tc } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const [progress, setProgress] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () =>
      bulkPublishChaptersInSeries(
        seriesId,
        { all: true, totalCount },
        (p) => setProgress(`${p.current} / ${p.total}`)
      ),
    onSuccess: (res) => {
      const { published, skipped, failed } = res
      if (published > 0) {
        toast.success(tt('publishedCount', { count: published }))
      } else {
        toast.message(tt('noChaptersPublished'))
      }
      if (skipped > 0 || failed > 0) {
        toast.message(tt('bulkPublishSkippedFailed', { skipped, failed }))
      }
      setOpen(false)
      setProgress(null)
      onPublished()
    },
    onError: () => {
      setProgress(null)
      toast.error(tt('bulkPublishFailed'))
    },
  })

  const isPublishing = mutation.isPending
  const allPublished =
    (totalCount ?? 0) > 0 &&
    publishedCount != null &&
    publishedCount >= (totalCount ?? 0)

  return (
    <>
      <Button
        type='button'
        variant='outline'
        className='transition-[transform] duration-300 active:scale-[0.98]'
        disabled={isPublishing || allPublished}
        onClick={() => setOpen(true)}
      >
        {isPublishing && <Loader2 className='size-4 animate-spin' />}
        {isPublishing ? td('publishing') : t('publishAll')}
      </Button>

      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (!isPublishing) setOpen(next)
        }}
      >
        <AlertDialogContent className='rounded-2xl'>
          <AlertDialogHeader>
            <AlertDialogTitle>{td('publishAllTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {td('publishAllDesc')}
              {progress ? (
                <span className='mt-2 block font-mono text-xs tabular-nums'>
                  {progress}
                </span>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPublishing}>
              {tc('cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isPublishing}
              onClick={(event) => {
                // Giữ dialog mở trong lúc chờ API để hiển thị tiến độ
                event.preventDefault()
                mutation.mutate()
              }}
            >
              {isPublishing && <Loader2 className='size-4 animate-spin' />}
              {isPublishing ? td('publishing') : td('publishAll')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
