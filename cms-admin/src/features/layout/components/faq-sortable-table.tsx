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
import { layoutApi, type FaqItem } from '@/lib/api/layout'
import { cn } from '@/lib/utils'

type Props = {
  items: FaqItem[]
  canReorder: boolean
  canEdit: boolean
  canDelete: boolean
  onEdit: (item: FaqItem) => void
  onDelete: (item: FaqItem) => void
  onVisibilityChange: (item: FaqItem, isVisible: boolean) => void
  onReordered: () => void
  visibilityPending?: boolean
}

function SortableFaqRow({
  item,
  index,
  canReorder,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
  onVisibilityChange,
  visibilityPending,
}: {
  item: FaqItem
  index: number
  canReorder: boolean
  canEdit: boolean
  canDelete: boolean
  onEdit: (item: FaqItem) => void
  onDelete: (item: FaqItem) => void
  onVisibilityChange: (item: FaqItem, isVisible: boolean) => void
  visibilityPending?: boolean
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
      <TableCell className='max-w-md'>
        <div className='font-medium'>{item.question}</div>
        <div className='line-clamp-2 text-xs text-muted-foreground'>{item.answer}</div>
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

export function FaqSortableTable({
  items: initialItems,
  canReorder: canReorderProp,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
  onVisibilityChange,
  onReordered,
  visibilityPending,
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
    mutationFn: (ids: string[]) => layoutApi.reorderFaq(ids),
    onSuccess: () => {
      toast.success(t('faq.reorderSuccess'))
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
                <TableHead>{t('faq.columns.question')}</TableHead>
                <TableHead>{t('faq.columns.visible')}</TableHead>
                <TableHead className='w-24' />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => (
                <SortableFaqRow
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
                />
              ))}
              {!items.length && (
                <TableRow>
                  <TableCell colSpan={5} className='h-24 text-center text-muted-foreground'>
                    {t('faq.empty')}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
        </Table>
      </SortableContext>
    </DndContext>
  )
}
