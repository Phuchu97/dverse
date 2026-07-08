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
import { DragHandleDots2Icon } from '@radix-ui/react-icons'
import { useMutation } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { layoutApi, type Banner } from '@/lib/api/layout'
import { resolveMediaUrl } from '@/lib/media-url'
import { cn } from '@/lib/utils'

type Props = {
  items: Banner[]
  canReorder: boolean
  canEdit: boolean
  canDelete: boolean
  onEdit: (item: Banner) => void
  onDelete: (item: Banner) => void
  onVisibilityChange: (item: Banner, isVisible: boolean) => void
  onReordered: () => void
  visibilityPending?: boolean
  formatSchedule: (startsAt?: string, endsAt?: string) => string
}

function SortableBannerRow({
  item,
  index,
  canReorder,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
  onVisibilityChange,
  visibilityPending,
  formatSchedule,
}: {
  item: Banner
  index: number
  canReorder: boolean
  canEdit: boolean
  canDelete: boolean
  onEdit: (item: Banner) => void
  onDelete: (item: Banner) => void
  onVisibilityChange: (item: Banner, isVisible: boolean) => void
  visibilityPending?: boolean
  formatSchedule: (startsAt?: string, endsAt?: string) => string
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled: !canReorder,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <TableRow
      ref={setNodeRef}
      style={style}
      className={cn('group transition-colors', isDragging && 'relative z-10 bg-muted/60 shadow-sm')}
    >
      <TableCell className='w-10 py-3'>
        {canReorder ? (
          <button
            type='button'
            className='flex h-8 w-8 cursor-grab items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:cursor-grabbing'
            {...attributes}
            {...listeners}
          >
            <DragHandleDots2Icon className='h-4 w-4' />
          </button>
        ) : null}
      </TableCell>
      <TableCell className='w-12 font-mono text-xs tabular-nums text-muted-foreground'>
        {index + 1}
      </TableCell>
      <TableCell>
        <img
          src={resolveMediaUrl(item.imageUrl)}
          alt=''
          className='h-10 w-24 rounded object-cover'
        />
      </TableCell>
      <TableCell>
        <div className='font-medium'>{item.title}</div>
        {item.subtitle && <div className='text-xs text-muted-foreground'>{item.subtitle}</div>}
      </TableCell>
      <TableCell className='max-w-[200px] truncate text-sm text-muted-foreground'>
        {item.linkType === 'series' ? `series:${item.seriesId ?? '—'}` : item.linkUrl || '—'}
      </TableCell>
      <TableCell className='text-xs text-muted-foreground'>
        {formatSchedule(item.startsAt, item.endsAt)}
      </TableCell>
      <TableCell>
        <Switch
          checked={item.isVisible}
          disabled={!canEdit || visibilityPending}
          onCheckedChange={(checked) => onVisibilityChange(item, checked)}
        />
      </TableCell>
      <TableCell>
        <div className='flex gap-1'>
          {canEdit && (
            <Button variant='ghost' size='icon' onClick={() => onEdit(item)}>
              <Pencil className='h-4 w-4' />
            </Button>
          )}
          {canDelete && (
            <Button variant='ghost' size='icon' onClick={() => onDelete(item)}>
              <Trash2 className='h-4 w-4 text-destructive' />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  )
}

export function BannerSortableTable({
  items: initialItems,
  canReorder: canReorderProp,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
  onVisibilityChange,
  onReordered,
  visibilityPending,
  formatSchedule,
}: Props) {
  const { t } = useTranslation('layout')
  const { t: tc } = useTranslation('common')
  const [items, setItems] = useState(initialItems)
  const canReorder = canReorderProp && items.length >= 2

  useEffect(() => {
    setItems(initialItems)
  }, [initialItems])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const reorderMutation = useMutation({
    mutationFn: (ids: string[]) => layoutApi.reorderBanners(ids),
    onSuccess: () => {
      toast.success(t('banner.reorderSuccess'))
      onReordered()
    },
    onError: () => {
      toast.error(tc('somethingWentWrong'))
      setItems(initialItems)
    },
  })

  const handleDragEnd = (event: DragEndEvent) => {
    if (reorderMutation.isPending || !canReorder) return

    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = items.findIndex((item) => item.id === active.id)
    const newIndex = items.findIndex((item) => item.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return

    const reordered = arrayMove(items, oldIndex, newIndex)
    setItems(reordered)
    reorderMutation.mutate(reordered.map((item) => item.id))
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
          <Table>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                <TableHead className='w-10' aria-hidden={!canReorder} />
                <TableHead className='w-12'>#</TableHead>
                <TableHead>{t('banner.columns.preview')}</TableHead>
                <TableHead>{t('banner.columns.title')}</TableHead>
                <TableHead>{t('banner.columns.link')}</TableHead>
                <TableHead>{t('banner.columns.schedule')}</TableHead>
                <TableHead>{t('banner.columns.visible')}</TableHead>
                <TableHead className='w-24' />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => (
                <SortableBannerRow
                  key={item.id}
                  item={item}
                  index={index}
                  canReorder={canReorder}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onVisibilityChange={onVisibilityChange}
                  visibilityPending={visibilityPending}
                  formatSchedule={formatSchedule}
                />
              ))}
              {!items.length && (
                <TableRow>
                  <TableCell colSpan={8} className='h-24 text-center text-muted-foreground'>
                    {t('banner.empty')}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
        </Table>
      </SortableContext>
    </DndContext>
  )
}
