import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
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
import { GripVertical, Trash2 } from 'lucide-react'
import type { ChapterPage } from '@/lib/api'
import { resolveMediaUrl } from '@/lib/media-url'
import { Button } from '@/components/ui/button'

type Props = {
  pages: ChapterPage[]
  onReorder: (pageIds: string[]) => void
  onDelete: (pageId: string) => void
}

function SortablePage({
  page,
  onDelete,
}: {
  page: ChapterPage
  onDelete: (id: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: page.id })
  const style = { transform: CSS.Transform.toString(transform), transition }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className='flex items-center gap-2 rounded border bg-background p-2'
    >
      <button
        type='button'
        className='cursor-grab touch-none'
        {...attributes}
        {...listeners}
      >
        <GripVertical className='h-4 w-4 text-muted-foreground' />
      </button>
      <img
        src={resolveMediaUrl(page.imageUrl)}
        alt=''
        className='h-16 w-12 rounded object-cover'
      />
      <span className='text-sm text-muted-foreground'>#{page.pageNumber}</span>
      <Button
        variant='ghost'
        size='icon'
        className='ms-auto'
        onClick={() => onDelete(page.id)}
      >
        <Trash2 className='h-4 w-4' />
      </Button>
    </div>
  )
}

export function PageReorderList({ pages, onReorder, onDelete }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = pages.findIndex((p) => p.id === active.id)
    const newIndex = pages.findIndex((p) => p.id === over.id)
    const reordered = arrayMove(pages, oldIndex, newIndex)
    onReorder(reordered.map((p) => p.id))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={pages.map((p) => p.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className='grid gap-2'>
          {pages.map((page) => (
            <SortablePage key={page.id} page={page} onDelete={onDelete} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
