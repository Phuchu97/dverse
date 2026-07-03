import { useQuery } from '@tanstack/react-query'
import { EyeOpenIcon, Pencil1Icon } from '@radix-ui/react-icons'
import { useState } from 'react'
import { BezelCard } from '@/components/cms/bezel-card'
import { Button } from '@/components/ui/button'
import { chaptersApi } from '@/lib/api'
import { isTextContentFormat } from '@/lib/content-format'
import { resolveMediaUrl } from '@/lib/media-url'
import { cn } from '@/lib/utils'
import { ChapterPageEditor } from './chapter-page-editor'
import { ChapterReaderPreviewModal } from './chapter-reader-preview-modal'

type Props = {
  chapterId: string
  editable?: boolean
  onUpdated?: () => void
}

type PanelMode = 'preview' | 'edit'

export function ChapterReaderContentPanel({
  chapterId,
  editable = false,
  onUpdated,
}: Props) {
  const [mode, setMode] = useState<PanelMode>('preview')
  const [previewOpen, setPreviewOpen] = useState(false)

  const { data: chapter, isLoading: chapterLoading } = useQuery({
    queryKey: ['chapter', chapterId],
    queryFn: async () => (await chaptersApi.get(chapterId)).data,
  })

  const isTextFormat = isTextContentFormat(chapter?.format)
  const pages = chapter?.pages ?? []
  const firstPage = pages[0]
  const pageCount = pages.length

  const { data: textContent, isLoading: textLoading } = useQuery({
    queryKey: ['chapter-text', chapterId],
    queryFn: async () => (await chaptersApi.getTextContent(chapterId)).data,
    enabled: isTextFormat,
  })

  const isLoading = chapterLoading || (isTextFormat && textLoading)
  const hasContent = isTextFormat
    ? Boolean(textContent?.content?.trim())
    : pageCount > 0

  const readerPreviewCapped =
    !isTextFormat &&
    chapter?.previewPagesCount != null &&
    chapter.previewPagesCount > 0 &&
    pageCount > chapter.previewPagesCount

  const title = chapter?.titleVn || `Chapter ${chapter?.chapterNumber ?? ''}`

  return (
    <>
      <BezelCard padding='sm' innerClassName='p-4 sm:p-5'>
        <div className='mb-4 flex flex-wrap items-start justify-between gap-3'>
          <div className='space-y-1'>
            <span className='inline-flex rounded-full bg-foreground/[0.04] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground'>
              {mode === 'preview' ? 'Preview mode' : 'Edit mode'}
            </span>
            <h4 className='text-sm font-semibold tracking-tight'>Reader preview</h4>
            <p className='max-w-md text-xs leading-relaxed text-muted-foreground'>
              {mode === 'preview'
                ? isTextFormat
                  ? 'Open a scrollable text preview as readers will see it.'
                  : 'Open the full reader preview with vertical or horizontal page flow.'
                : isTextFormat
                  ? 'Text chapters are edited in the text editor above.'
                  : 'Upload, reorder, and remove pages. Changes save immediately.'}
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            {editable && !isTextFormat && (
              <Button
                type='button'
                variant={mode === 'edit' ? 'default' : 'outline'}
                size='sm'
                className='rounded-full transition-[transform] duration-300 active:scale-[0.98]'
                onClick={() => setMode((current) => (current === 'edit' ? 'preview' : 'edit'))}
              >
                <Pencil1Icon className='me-1.5 h-3.5 w-3.5' />
                {mode === 'edit' ? 'Done editing' : 'Edit pages'}
              </Button>
            )}
          </div>
        </div>

        {readerPreviewCapped && mode === 'preview' && (
          <p className='mb-3 text-[11px] uppercase tracking-wider text-muted-foreground'>
            Readers see {chapter?.previewPagesCount} of {pageCount} pages
          </p>
        )}

        {isLoading ? (
          <p className='text-sm text-muted-foreground'>Loading preview...</p>
        ) : mode === 'edit' && editable && !isTextFormat ? (
          <ChapterPageEditor chapterId={chapterId} onUpdated={onUpdated} />
        ) : (
          <button
            type='button'
            disabled={!hasContent}
            onClick={() => hasContent && setPreviewOpen(true)}
            className={cn(
              'group relative w-full overflow-hidden rounded-2xl text-start ring-1 ring-foreground/[0.08] transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
              hasContent
                ? 'cursor-pointer hover:ring-foreground/15 active:scale-[0.995]'
                : 'cursor-not-allowed opacity-60'
            )}
          >
            <div className='relative min-h-[220px] bg-muted/25'>
              {isTextFormat ? (
                <div className='flex min-h-[220px] flex-col items-center justify-center gap-3 px-6 py-10 text-center'>
                  <span className='flex h-12 w-12 items-center justify-center rounded-full bg-foreground/[0.06] ring-1 ring-foreground/[0.08] transition-transform duration-500 group-hover:scale-105'>
                    <EyeOpenIcon className='h-5 w-5 text-foreground/80' />
                  </span>
                  <div>
                    <p className='text-sm font-medium'>View text preview</p>
                    <p className='mt-1 text-xs text-muted-foreground'>
                      Click to open the reader preview modal
                    </p>
                  </div>
                </div>
              ) : firstPage ? (
                <>
                  <img
                    src={resolveMediaUrl(firstPage.imageUrl)}
                    alt='Chapter preview cover'
                    className='h-[220px] w-full object-cover object-top opacity-80 blur-[1px] transition-[opacity,transform] duration-700 group-hover:scale-[1.02] group-hover:opacity-90'
                  />
                  <div className='absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/45 px-6 py-10 text-center backdrop-blur-[2px] transition-colors duration-500 group-hover:bg-background/35'>
                    <span className='flex h-12 w-12 items-center justify-center rounded-full bg-background/80 ring-1 ring-foreground/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-transform duration-500 group-hover:scale-105'>
                      <EyeOpenIcon className='h-5 w-5' />
                    </span>
                    <div>
                      <p className='text-sm font-medium'>Open reader preview</p>
                      <p className='mt-1 text-xs text-muted-foreground'>
                        {pageCount} page{pageCount === 1 ? '' : 's'} · vertical or horizontal view
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <div className='flex min-h-[220px] flex-col items-center justify-center gap-2 px-6 py-10 text-center'>
                  <p className='text-sm font-medium text-muted-foreground'>No preview content yet</p>
                  {editable && (
                    <p className='text-xs text-muted-foreground'>
                      Use Edit pages to upload chapter images
                    </p>
                  )}
                </div>
              )}
            </div>
          </button>
        )}
      </BezelCard>

      <ChapterReaderPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title={title}
        pages={pages.map((page) => ({
          id: page.id,
          imageUrl: page.imageUrl,
          pageNumber: page.pageNumber,
        }))}
        textContent={isTextFormat ? textContent?.content : undefined}
        previewPagesCount={chapter?.previewPagesCount}
      />
    </>
  )
}

/** @deprecated Use ChapterReaderContentPanel */
export function ChapterPreviewPanel(props: Omit<Props, 'editable' | 'onUpdated'>) {
  return <ChapterReaderContentPanel {...props} editable={false} />
}
