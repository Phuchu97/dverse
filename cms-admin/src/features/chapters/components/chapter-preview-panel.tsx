import { useQuery } from '@tanstack/react-query'
import { chaptersApi } from '@/lib/api'
import { ScrollArea } from '@/components/ui/scroll-area'
import { BezelCard } from '@/components/cms/bezel-card'

type Props = { chapterId: string; horizontal?: boolean }

export function ChapterPreviewPanel({ chapterId, horizontal }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['chapter-preview', chapterId],
    queryFn: async () => (await chaptersApi.preview(chapterId)).data,
  })

  const pages = data?.pages ?? []
  const textPreview = data?.textPreview

  return (
    <BezelCard padding='sm'>
      <div className='mb-2 flex items-center justify-between'>
        <h4 className='text-sm font-medium'>Reader preview</h4>
        {data?.limited && (
          <span className='text-[10px] uppercase tracking-wider text-muted-foreground'>
            Limited preview
          </span>
        )}
      </div>
      {isLoading ? (
        <p className='text-sm text-muted-foreground'>Loading preview...</p>
      ) : textPreview ? (
        <ScrollArea className='h-64'>
          <pre className='whitespace-pre-wrap text-sm leading-relaxed'>{textPreview}</pre>
        </ScrollArea>
      ) : (
        <ScrollArea className='h-64'>
          <div className={horizontal ? 'flex gap-2' : 'flex flex-col gap-2'}>
            {pages.map((p) => (
              <img
                key={p.id}
                src={p.imageUrl}
                alt={`Page ${p.pageNumber}`}
                className={horizontal ? 'h-48 w-auto shrink-0 rounded' : 'w-full rounded'}
                loading='lazy'
              />
            ))}
            {!pages.length && (
              <p className='text-sm text-muted-foreground'>No preview content yet</p>
            )}
          </div>
        </ScrollArea>
      )}
    </BezelCard>
  )
}
