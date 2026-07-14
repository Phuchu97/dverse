import { useEffect, useMemo, useState } from 'react'
import {
  DragHandleDots2Icon,
  TrashIcon,
  UploadIcon,
} from '@radix-ui/react-icons'
import { useMutation } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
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
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { chaptersApi, type Chapter } from '@/lib/api'
import { bulkPublishChaptersInSeries } from '@/lib/bulk-publish-chapters'
import { isTextContentFormat } from '@/lib/content-format'
import { cn } from '@/lib/utils'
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
import { Checkbox } from '@/components/ui/checkbox'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { BezelCard } from '@/components/cms/bezel-card'
import { StatusPill } from '@/components/cms/status-pill'
import { canBulkPublish, canEditChapterContent } from '../lib/chapter-workflow'

type Props = {
  seriesId: string
  chapters: Chapter[]
  totalCount?: number
  publishedCount?: number
  isOneshot?: boolean
  canPublish?: boolean
  canUpload?: boolean
  canDelete?: boolean
  canReorder?: boolean
  onReordered: () => void
  onDelete: (chapter: Chapter) => void
  onBulkPublished: () => void
}

function SortableChapterRow({
  chapter,
  seriesId,
  canReorder,
  allowDelete,
  canUpload,
  showSelect,
  selected,
  onToggleSelect,
  onDelete,
}: {
  chapter: Chapter
  seriesId: string
  canReorder: boolean
  allowDelete: boolean
  canUpload: boolean
  showSelect: boolean
  selected: boolean
  onToggleSelect: (checked: boolean) => void
  onDelete: (chapter: Chapter) => void
}) {
  const { t } = useTranslation('chapters', { keyPrefix: 'table' })
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: chapter.id,
    disabled: !canReorder,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const title =
    chapter.titleVn || t('chapterFallback', { number: chapter.chapterNumber })
  const publishable = canBulkPublish(chapter.status)

  return (
    <TableRow
      ref={setNodeRef}
      style={style}
      className={cn(
        'group transition-colors',
        isDragging && 'relative z-10 bg-muted/60 shadow-sm',
        selected && 'bg-foreground/[0.03]'
      )}
    >
      {showSelect && (
        <TableCell className='w-10 py-3 pe-0'>
          <Checkbox
            checked={selected}
            disabled={!publishable}
            onCheckedChange={(value) => onToggleSelect(value === true)}
            aria-label={t('selectChapter', { title })}
          />
        </TableCell>
      )}
      <TableCell className='w-10 py-3 pe-0'>
        {canReorder ? (
          <button
            type='button'
            aria-label={t('reorderChapter', { title })}
            className='flex h-8 w-8 cursor-grab items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground active:cursor-grabbing'
            {...attributes}
            {...listeners}
          >
            <DragHandleDots2Icon className='h-4 w-4' />
          </button>
        ) : null}
      </TableCell>
      <TableCell className='w-14 py-3 font-mono text-sm text-muted-foreground tabular-nums'>
        {chapter.chapterNumber}
      </TableCell>
      <TableCell className='py-3'>
        <Link
          to='/chapters/$chapterId'
          params={{ chapterId: chapter.id }}
          className='leading-snug font-medium hover:underline'
        >
          {title}
        </Link>
        {chapter.titleEn && (
          <p className='mt-0.5 truncate text-xs text-muted-foreground'>
            {chapter.titleEn}
          </p>
        )}
      </TableCell>
      <TableCell className='py-3'>
        <StatusPill status={chapter.status} />
      </TableCell>
      <TableCell className='py-3 text-end'>
        <div className='flex flex-wrap justify-end gap-1 opacity-90 transition-opacity group-hover:opacity-100'>
          <Button variant='ghost' size='icon' className='h-8 w-8' asChild>
            <Link
              to='/chapters/$chapterId'
              params={{ chapterId: chapter.id }}
              title={t('open')}
            >
              <Eye className='h-4 w-4' />
              <span className='sr-only'>{t('open')}</span>
            </Link>
          </Button>
          {!isTextContentFormat(chapter.format) &&
            canUpload &&
            canEditChapterContent(chapter.status) && (
              <Button variant='ghost' size='icon' className='h-8 w-8' asChild>
                <Link
                  to='/series/$seriesId/chapters/new'
                  params={{ seriesId }}
                  search={{ chapterId: chapter.id }}
                  title={t('upload')}
                >
                  <UploadIcon className='h-4 w-4' />
                  <span className='sr-only'>{t('upload')}</span>
                </Link>
              </Button>
            )}
          {allowDelete && (
            <Button
              variant='ghost'
              size='icon'
              className='h-8 w-8 text-destructive hover:text-destructive'
              onClick={() => onDelete(chapter)}
            >
              <TrashIcon className='h-4 w-4' />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  )
}

export function ChapterSortableTable({
  seriesId,
  chapters,
  totalCount,
  publishedCount,
  isOneshot = false,
  canPublish = false,
  canUpload = false,
  canDelete = false,
  canReorder: canReorderProp = false,
  onReordered,
  onDelete,
  onBulkPublished,
}: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'table' })
  const { t: td } = useTranslation('chapters', { keyPrefix: 'dialogs' })
  const { t: tt } = useTranslation('chapters', { keyPrefix: 'toast' })
  const { t: tc } = useTranslation('common')
  const [items, setItems] = useState(chapters)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [publishAllOpen, setPublishAllOpen] = useState(false)
  const [publishProgress, setPublishProgress] = useState<string | null>(null)
  const isPaginated = (totalCount ?? chapters.length) > chapters.length
  const canReorder =
    canReorderProp && !isOneshot && !isPaginated && items.length >= 2
  const showSelect = canPublish && !isOneshot
  const allowDelete = canDelete && !isOneshot

  useEffect(() => {
    setItems(chapters)
    setSelectedIds(new Set())
  }, [chapters])

  const publishableOnPage = useMemo(
    () => items.filter((chapter) => canBulkPublish(chapter.status)),
    [items]
  )

  const selectedPublishable = useMemo(
    () =>
      items.filter(
        (chapter) =>
          selectedIds.has(chapter.id) && canBulkPublish(chapter.status)
      ),
    [items, selectedIds]
  )

  const allOnPageSelected =
    publishableOnPage.length > 0 &&
    publishableOnPage.every((chapter) => selectedIds.has(chapter.id))

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const reorderMutation = useMutation({
    mutationFn: (ids: string[]) => chaptersApi.reorderInSeries(seriesId, ids),
    onSuccess: () => {
      toast.success(tt('chapterOrderUpdated'))
      onReordered()
    },
    onError: () => {
      toast.error(tt('chapterOrderFailed'))
      setItems(chapters)
    },
  })

  const bulkPublishMutation = useMutation({
    mutationFn: (payload: { chapterIds?: string[]; all?: boolean }) =>
      bulkPublishChaptersInSeries(
        seriesId,
        {
          all: payload.all,
          chapterIds: payload.chapterIds,
          totalCount,
        },
        payload.all
          ? (progress) =>
              setPublishProgress(`${progress.current} / ${progress.total}`)
          : undefined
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
      setSelectedIds(new Set())
      setPublishAllOpen(false)
      setPublishProgress(null)
      onBulkPublished()
    },
    onError: () => {
      setPublishProgress(null)
      toast.error(tt('bulkPublishFailed'))
    },
  })

  const stats = useMemo(() => {
    if (publishedCount != null && totalCount != null) {
      const published = publishedCount
      const remaining = Math.max(0, totalCount - published)
      return { published, inReview: 0, drafts: remaining }
    }
    const published = items.filter((c) => c.status === 'published').length
    const inReview = items.filter((c) =>
      ['pending_review', 'approved', 'scheduled'].includes(c.status)
    ).length
    const drafts = items.filter((c) =>
      ['draft', 'hidden'].includes(c.status)
    ).length
    return { published, inReview, drafts }
  }, [items, publishedCount, totalCount])

  const toggleSelectAllOnPage = (checked: boolean) => {
    if (!checked) {
      setSelectedIds(new Set())
      return
    }
    setSelectedIds(new Set(publishableOnPage.map((chapter) => chapter.id)))
  }

  const toggleRow = (chapterId: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (checked) next.add(chapterId)
      else next.delete(chapterId)
      return next
    })
  }

  const handleDragEnd = (event: DragEndEvent) => {
    if (reorderMutation.isPending) return

    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = items.findIndex((c) => c.id === active.id)
    const newIndex = items.findIndex((c) => c.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return

    const reordered = arrayMove(items, oldIndex, newIndex).map(
      (chapter, index) => ({
        ...chapter,
        chapterNumber: index + 1,
      })
    )

    setItems(reordered)
    reorderMutation.mutate(reordered.map((c) => c.id))
  }

  const isPublishing = bulkPublishMutation.isPending
  const allPublished =
    (totalCount ?? 0) > 0 &&
    publishedCount != null &&
    publishedCount >= (totalCount ?? 0)

  return (
    <BezelCard padding='sm' innerClassName='overflow-hidden p-0'>
      <div className='flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-3'>
        <div className='space-y-1'>
          <p className='text-sm font-medium'>
            {isOneshot ? t('content') : t('chapterList')}
          </p>
          {showSelect && selectedIds.size > 0 && (
            <p className='font-mono text-xs text-muted-foreground tabular-nums'>
              {t('selectedCount', { count: selectedPublishable.length })}
            </p>
          )}
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <div className='flex flex-wrap gap-2 text-xs'>
            <span className='rounded-full bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-700 dark:text-emerald-300'>
              {t('live', { count: stats.published })}
            </span>
            <span className='rounded-full bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700 dark:text-amber-300'>
              {t('inReview', { count: stats.inReview })}
            </span>
            <span className='rounded-full bg-muted px-2.5 py-1 font-medium text-muted-foreground'>
              {t('draft', { count: stats.drafts })}
            </span>
          </div>
          {showSelect && (
            <>
              {selectedPublishable.length > 0 && (
                <Button
                  type='button'
                  size='sm'
                  disabled={isPublishing}
                  onClick={() =>
                    bulkPublishMutation.mutate({
                      chapterIds: selectedPublishable.map(
                        (chapter) => chapter.id
                      ),
                    })
                  }
                >
                  {t('publishSelected', { count: selectedPublishable.length })}
                </Button>
              )}
              <Button
                type='button'
                variant='outline'
                size='sm'
                disabled={isPublishing || allPublished}
                onClick={() => setPublishAllOpen(true)}
              >
                {t('publishAll')}
              </Button>
            </>
          )}
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={items.map((c) => c.id)}
          strategy={verticalListSortingStrategy}
        >
          <Table data-stagger-rows>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                {showSelect && (
                  <TableHead className='w-10'>
                    <Checkbox
                      checked={allOnPageSelected}
                      onCheckedChange={(value) =>
                        toggleSelectAllOnPage(value === true)
                      }
                      aria-label={t('selectAllPublishable')}
                    />
                  </TableHead>
                )}
                <TableHead className='w-10' aria-hidden={!canReorder} />
                <TableHead className='w-14'>#</TableHead>
                <TableHead>{t('title')}</TableHead>
                <TableHead>{tc('status')}</TableHead>
                <TableHead className='text-end'>{tc('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((chapter) => (
                <SortableChapterRow
                  key={chapter.id}
                  chapter={chapter}
                  seriesId={seriesId}
                  canReorder={canReorder}
                  allowDelete={allowDelete}
                  canUpload={canUpload}
                  showSelect={showSelect}
                  selected={selectedIds.has(chapter.id)}
                  onToggleSelect={(checked) => toggleRow(chapter.id, checked)}
                  onDelete={onDelete}
                />
              ))}
            </TableBody>
          </Table>
        </SortableContext>
      </DndContext>

      <AlertDialog open={publishAllOpen} onOpenChange={setPublishAllOpen}>
        <AlertDialogContent className='rounded-2xl'>
          <AlertDialogHeader>
            <AlertDialogTitle>{td('publishAllTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {td('publishAllDesc')}
              {publishProgress ? (
                <span className='mt-2 block font-mono text-xs tabular-nums'>
                  {publishProgress}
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
              onClick={() => bulkPublishMutation.mutate({ all: true })}
            >
              {isPublishing ? td('publishing') : td('publishAll')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </BezelCard>
  )
}
