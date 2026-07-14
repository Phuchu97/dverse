import { useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { chaptersApi, type Chapter } from '@/lib/api'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { ChapterPreviewPanel } from './chapter-reader-content-panel'
import { PageReorderList } from './page-reorder-list'

type Props = {
  chapter: Chapter | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdated: () => void
}

export function ChapterUploadSheet({
  chapter,
  open,
  onOpenChange,
  onUpdated,
}: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'uploadSheet' })
  const { t: tt } = useTranslation('chapters', { keyPrefix: 'toast' })
  const fileRef = useRef<HTMLInputElement>(null)
  const [pages, setPages] = useState(chapter?.pages ?? [])

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => chaptersApi.uploadPages(chapter!.id, files),
    onSuccess: (res) => {
      if (res.data.warnings?.length) toast.warning(res.data.warnings.join('; '))
      setPages((p) => [...p, ...res.data.pages])
      onUpdated()
      toast.success(tt('uploaded'))
    },
  })

  const reorderMutation = useMutation({
    mutationFn: (pageIds: string[]) =>
      chaptersApi.reorderPages(chapter!.id, pageIds),
    onSuccess: () => onUpdated(),
  })

  const deleteMutation = useMutation({
    mutationFn: (pageId: string) => chaptersApi.deletePage(chapter!.id, pageId),
    onSuccess: (_, pageId) => {
      setPages((p) => p.filter((x) => x.id !== pageId))
      onUpdated()
    },
  })

  if (!chapter) return null

  const displayPages = pages.length ? pages : (chapter.pages ?? [])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='w-full overflow-y-auto sm:max-w-xl'>
        <SheetHeader>
          <SheetTitle>
            {t('title', { number: chapter.chapterNumber })}
          </SheetTitle>
        </SheetHeader>
        <div className='mt-4 space-y-4'>
          <div
            className='cursor-pointer rounded-lg border-2 border-dashed p-8 text-center hover:bg-muted/50'
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              if (e.dataTransfer.files.length)
                uploadMutation.mutate(Array.from(e.dataTransfer.files))
            }}
          >
            <Upload className='mx-auto mb-2 h-8 w-8 text-muted-foreground' />
            <p className='text-sm text-muted-foreground'>{t('dragDrop')}</p>
          </div>
          <input
            ref={fileRef}
            type='file'
            accept='image/*'
            multiple
            className='hidden'
            onChange={(e) =>
              e.target.files?.length &&
              uploadMutation.mutate(Array.from(e.target.files))
            }
          />
          {uploadMutation.isPending && (
            <p className='text-sm'>{t('uploading')}</p>
          )}
          <PageReorderList
            pages={displayPages}
            onReorder={(ids) => reorderMutation.mutate(ids)}
            onDelete={(id) => deleteMutation.mutate(id)}
          />
          <ChapterPreviewPanel chapterId={chapter.id} />
        </div>
        <Button
          className='mt-4'
          variant='outline'
          onClick={() => onOpenChange(false)}
        >
          {t('close')}
        </Button>
      </SheetContent>
    </Sheet>
  )
}
