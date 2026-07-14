import { useState } from 'react'
import { EyeOpenIcon, Pencil1Icon } from '@radix-ui/react-icons'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { chaptersApi } from '@/lib/api'
import { isTextContentFormat } from '@/lib/content-format'
import { resolveMediaUrl } from '@/lib/media-url'
import { overlayImageScrim, overlayPanel } from '@/lib/overlays'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { BezelCard } from '@/components/cms/bezel-card'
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
  const { t } = useTranslation('chapters', { keyPrefix: 'reader' })
  const { t: td } = useTranslation('chapters', { keyPrefix: 'detail' })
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

  const title =
    chapter?.titleVn ||
    td('titleFallback', { number: chapter?.chapterNumber ?? '' })

  return (
    <>
      <BezelCard padding='sm' innerClassName='p-4 sm:p-5'>
        <div className='mb-4 flex flex-wrap items-start justify-between gap-3'>
          <div className='space-y-1'>
            <span className='inline-flex rounded-full bg-foreground/[0.04] px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-muted-foreground uppercase'>
              {mode === 'preview' ? t('previewMode') : t('editMode')}
            </span>
            <h4 className='text-sm font-semibold tracking-tight'>
              {t('title')}
            </h4>
            <p className='max-w-md text-xs leading-relaxed text-muted-foreground'>
              {mode === 'preview'
                ? isTextFormat
                  ? t('textPreviewHint')
                  : t('imagePreviewHint')
                : isTextFormat
                  ? t('textEditHint')
                  : t('imageEditHint')}
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            {editable && !isTextFormat && (
              <Button
                type='button'
                variant={mode === 'edit' ? 'default' : 'outline'}
                size='sm'
                className='transition-[transform] duration-300 active:scale-[0.98]'
                onClick={() =>
                  setMode((current) =>
                    current === 'edit' ? 'preview' : 'edit'
                  )
                }
              >
                <Pencil1Icon className='me-1.5 h-3.5 w-3.5' />
                {mode === 'edit' ? t('doneEditing') : t('editPages')}
              </Button>
            )}
          </div>
        </div>

        {readerPreviewCapped && mode === 'preview' && (
          <p className='mb-3 text-[11px] tracking-wider text-muted-foreground uppercase'>
            {t('readersSeePages', {
              preview: chapter?.previewPagesCount,
              total: pageCount,
            })}
          </p>
        )}

        {isLoading ? (
          <p className='text-sm text-muted-foreground'>{t('loadingPreview')}</p>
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
                    <p className='text-sm font-medium'>
                      {t('viewTextPreview')}
                    </p>
                    <p className='mt-1 text-xs text-muted-foreground'>
                      {t('clickOpenModal')}
                    </p>
                  </div>
                </div>
              ) : firstPage ? (
                <>
                  <img
                    src={resolveMediaUrl(firstPage.imageUrl)}
                    alt={t('previewCoverAlt')}
                    className='h-[220px] w-full object-cover object-top opacity-80 blur-[1px] transition-[opacity,transform] duration-700 group-hover:scale-[1.02] group-hover:opacity-90'
                  />
                  <div
                    className={cn(
                      'absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 py-10 text-center transition-colors duration-500',
                      overlayImageScrim
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-12 w-12 items-center justify-center rounded-full shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-foreground/[0.1] transition-transform duration-500 group-hover:scale-105',
                        overlayPanel
                      )}
                    >
                      <EyeOpenIcon className='h-5 w-5' />
                    </span>
                    <div>
                      <p className='text-sm font-medium'>
                        {t('openReaderPreview')}
                      </p>
                      <p className='mt-1 text-xs text-muted-foreground'>
                        {t('pageCountView', { count: pageCount })}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <div className='flex min-h-[220px] flex-col items-center justify-center gap-2 px-6 py-10 text-center'>
                  <p className='text-sm font-medium text-muted-foreground'>
                    {t('noPreviewYet')}
                  </p>
                  {editable && (
                    <p className='text-xs text-muted-foreground'>
                      {t('uploadToPreview')}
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
export function ChapterPreviewPanel(
  props: Omit<Props, 'editable' | 'onUpdated'>
) {
  return <ChapterReaderContentPanel {...props} editable={false} />
}
