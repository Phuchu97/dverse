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
import { useMutation } from '@tanstack/react-query'
import { DragHandleDots2Icon } from '@radix-ui/react-icons'
import { toast } from 'sonner'
import { BezelCard } from '@/components/cms/bezel-card'
import { chaptersApi, type Chapter } from '@/lib/api'

type Props = {
  seriesId: string
  chapters: Chapter[]
  onReordered: () => void
}

function SortableRow({ chapter }: { chapter: Chapter }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: chapter.id,
  })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className='flex items-center gap-3 rounded-xl bg-muted/30 px-3 py-2 text-sm'
    >
      <button type='button' className='cursor-grab text-muted-foreground' {...attributes} {...listeners}>
        <DragHandleDots2Icon className='h-4 w-4' />
      </button>
      <span className='font-mono tabular-nums text-muted-foreground'>#{chapter.chapterNumber}</span>
      <span className='flex-1 truncate'>{chapter.titleVn || `Chapter ${chapter.chapterNumber}`}</span>
    </div>
  )
}

export function ChapterReorderList({ seriesId, chapters, onReordered }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const reorderMutation = useMutation({
    mutationFn: (ids: string[]) => chaptersApi.reorderInSeries(seriesId, ids),
    onSuccess: () => {
      toast.success('Chapter order updated')
      onReordered()
    },
    onError: () => toast.error('Reorder failed'),
  })

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = chapters.findIndex((c) => c.id === active.id)
    const newIndex = chapters.findIndex((c) => c.id === over.id)
    const reordered = arrayMove(chapters, oldIndex, newIndex)
    reorderMutation.mutate(reordered.map((c) => c.id))
  }

  if (chapters.length < 2) return null

  return (
    <BezelCard>
      <h3 className='mb-3 text-sm font-medium'>Drag to reorder chapters</h3>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={chapters.map((c) => c.id)} strategy={verticalListSortingStrategy}>
          <div className='space-y-2'>
            {chapters.map((ch) => (
              <SortableRow key={ch.id} chapter={ch} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </BezelCard>
  )
}
