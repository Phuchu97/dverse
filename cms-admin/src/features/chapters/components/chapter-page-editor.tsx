import { useRef, useState } from 'react'
import { UploadIcon } from '@radix-ui/react-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVerticalIcon, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { chaptersApi, type ChapterPage } from '@/lib/api'
import { resolveMediaUrl } from '@/lib/media-url'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ChapterLayoutModeToggle } from './chapter-layout-mode-toggle'

type Props = {
  chapterId: string
  onUpdated?: () => void
}

function SortablePageItem({
  page,
  index,
  layoutMode,
  onDelete,
  deleting,
}: {
  page: ChapterPage
  index: number
  layoutMode: 'vertical' | 'horizontal'
  onDelete: (id: string) => void
  deleting: boolean
}) {
  const { t } = useTranslation('chapters', { keyPrefix: 'editor' })
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({
      id: page.id,
    })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'rounded-xl bg-muted/40 p-3 ring-1 ring-foreground/[0.05] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
        layoutMode === 'vertical' ? 'mx-auto w-[220px]' : 'w-[220px] shrink-0'
      )}
    >
      <div className='mb-2 flex items-center gap-2'>
        <button
          type='button'
          className='cursor-grab touch-none text-muted-foreground active:cursor-grabbing'
          aria-label={t('reorderPage', { number: index + 1 })}
          {...attributes}
          {...listeners}
        >
          <GripVerticalIcon className='h-4 w-4' />
        </button>
        <p className='font-mono text-xs text-muted-foreground tabular-nums'>
          #{index + 1}
        </p>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='ms-auto h-8 w-8 text-muted-foreground hover:text-destructive'
          disabled={deleting}
          onClick={() => onDelete(page.id)}
          aria-label={t('removePage', { number: index + 1 })}
        >
          <Trash2 className='h-4 w-4' />
        </Button>
      </div>
      <div className='mx-auto h-[220px] w-full overflow-hidden rounded-lg border border-foreground/10 bg-background/30'>
        <img
          src={resolveMediaUrl(page.imageUrl)}
          alt={t('pageAlt', { number: page.pageNumber })}
          className='block h-full w-full object-contain'
        />
      </div>
    </li>
  )
}

export function ChapterPageEditor({ chapterId, onUpdated }: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'editor' })
  const { t: tt } = useTranslation('chapters', { keyPrefix: 'toast' })
  const fileRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const [layoutMode, setLayoutMode] = useState<'vertical' | 'horizontal'>(
    'vertical'
  )
  const [pages, setPages] = useState<ChapterPage[]>([])

  const { data: chapter, isLoading } = useQuery({
    queryKey: ['chapter', chapterId],
    queryFn: async () => (await chaptersApi.get(chapterId)).data,
  })

  const displayPages = pages.length > 0 ? pages : (chapter?.pages ?? [])

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['chapter', chapterId] })
    onUpdated?.()
  }

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => chaptersApi.uploadPages(chapterId, files),
    onSuccess: (res) => {
      if (res.data.warnings?.length) toast.warning(res.data.warnings.join('; '))
      setPages((prev) => [...prev, ...res.data.pages])
      invalidate()
      toast.success(tt('pagesUploaded'))
    },
    onError: () => toast.error(tt('uploadPagesFailed')),
  })

  const reorderMutation = useMutation({
    mutationFn: (pageIds: string[]) =>
      chaptersApi.reorderPages(chapterId, pageIds),
    onSuccess: () => {
      invalidate()
      toast.success(tt('pageOrderUpdated'))
    },
    onError: () => {
      setPages(chapter?.pages ?? [])
      toast.error(tt('pageOrderFailed'))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (pageId: string) => chaptersApi.deletePage(chapterId, pageId),
    onSuccess: (_, pageId) => {
      setPages((prev) => prev.filter((page) => page.id !== pageId))
      invalidate()
      toast.success(tt('pageRemoved'))
    },
    onError: () => toast.error(tt('pageRemoveFailed')),
  })

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const handleDragEnd = (event: DragEndEvent) => {
    if (reorderMutation.isPending) return
    const { active, over } = event
    if (!over || active.id === over.id) return

    const current = displayPages
    const oldIndex = current.findIndex((page) => page.id === active.id)
    const newIndex = current.findIndex((page) => page.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return

    const reordered = arrayMove(current, oldIndex, newIndex)
    setPages(reordered)
    reorderMutation.mutate(reordered.map((page) => page.id))
  }

  const handleFiles = (files: FileList | File[]) => {
    const list = Array.from(files).filter((file) =>
      file.type.startsWith('image/')
    )
    if (!list.length) {
      toast.error(tt('selectImages'))
      return
    }
    uploadMutation.mutate(list)
  }

  if (isLoading) {
    return <p className='text-sm text-muted-foreground'>{t('loadingPages')}</p>
  }

  return (
    <div className='space-y-4'>
      <div
        role='button'
        tabIndex={0}
        className={cn(
          'cursor-pointer rounded-2xl border border-dashed border-foreground/15 p-10 text-center',
          'transition-[background-color,transform] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
          'hover:bg-foreground/[0.03] active:scale-[0.99]',
          uploadMutation.isPending && 'pointer-events-none opacity-70'
        )}
        onClick={() => fileRef.current?.click()}
        onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files)
        }}
      >
        <UploadIcon className='mx-auto mb-2 h-8 w-8 text-muted-foreground' />
        <p className='text-sm font-medium'>{t('dragDropImages')}</p>
        <p className='mt-1 text-xs text-muted-foreground'>
          {uploadMutation.isPending ? t('uploading') : t('pagesAppended')}
        </p>
      </div>
      <input
        ref={fileRef}
        type='file'
        accept='image/*'
        multiple
        className='hidden'
        onChange={(e) => e.target.files?.length && handleFiles(e.target.files)}
      />

      {displayPages.length > 0 ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={displayPages.map((page) => page.id)}
            strategy={
              layoutMode === 'vertical'
                ? verticalListSortingStrategy
                : horizontalListSortingStrategy
            }
          >
            <div className='space-y-3'>
              <div className='flex items-center justify-between gap-3'>
                <p className='text-xs text-muted-foreground'>
                  {t('pageCountReorder', { count: displayPages.length })}
                </p>
                <ChapterLayoutModeToggle
                  value={layoutMode}
                  onChange={setLayoutMode}
                />
              </div>
              <div
                className={cn(
                  'rounded-2xl border border-foreground/10 bg-background/30 p-3 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
                  layoutMode === 'vertical'
                    ? 'max-h-[980px] overflow-y-auto'
                    : 'overflow-x-auto overflow-y-hidden scroll-smooth'
                )}
              >
                <ul
                  className={cn(
                    'gap-3 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
                    layoutMode === 'vertical'
                      ? 'mx-auto grid max-w-2xl grid-cols-1'
                      : 'flex w-max min-w-full pb-1'
                  )}
                >
                  {displayPages.map((page, index) => (
                    <SortablePageItem
                      key={page.id}
                      page={page}
                      index={index}
                      layoutMode={layoutMode}
                      deleting={deleteMutation.isPending}
                      onDelete={(id) => deleteMutation.mutate(id)}
                    />
                  ))}
                </ul>
              </div>
            </div>
          </SortableContext>
        </DndContext>
      ) : (
        <p className='text-sm text-muted-foreground'>{t('noPagesYet')}</p>
      )}
    </div>
  )
}
