import { useState } from 'react'
import { Cross2Icon } from '@radix-ui/react-icons'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ChapterLayoutModeToggle } from './chapter-layout-mode-toggle'
import {
  ChapterPageReaderView,
  type ReaderPage,
} from './chapter-page-reader-view'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  pages?: ReaderPage[]
  textContent?: string
  previewPagesCount?: number | null
}

export function ChapterReaderPreviewModal({
  open,
  onOpenChange,
  title,
  pages = [],
  textContent,
  previewPagesCount,
}: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'reader' })
  const [layoutMode, setLayoutMode] = useState<'vertical' | 'horizontal'>(
    'vertical'
  )
  const isText = textContent != null

  const readerPreviewCapped =
    previewPagesCount != null &&
    previewPagesCount > 0 &&
    pages.length > previewPagesCount

  const visiblePages =
    readerPreviewCapped && !isText ? pages.slice(0, previewPagesCount) : pages

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className='flex max-h-[min(94dvh,980px)] w-[min(98vw,1280px)] max-w-[min(98vw,1280px)] flex-col gap-0 overflow-hidden rounded-[1.75rem] border-foreground/10 p-0 sm:max-w-[min(98vw,1280px)]'
      >
        <DialogTitle className='sr-only'>{title}</DialogTitle>

        <div className='flex shrink-0 items-center gap-4 border-b border-border/60 px-4 py-3 sm:px-5'>
          {readerPreviewCapped ? (
            <p className='me-auto text-[11px] tracking-wider text-muted-foreground uppercase'>
              {t('paywallPreview', {
                preview: previewPagesCount,
                total: pages.length,
              })}
            </p>
          ) : (
            <span className='flex-1' aria-hidden='true' />
          )}
          <div className='flex items-center gap-4'>
            {!isText && pages.length > 0 && (
              <ChapterLayoutModeToggle
                value={layoutMode}
                onChange={setLayoutMode}
              />
            )}
            <DialogClose asChild>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                className='h-9 w-9 opacity-80 transition-[transform,opacity] duration-300 hover:opacity-100 active:scale-[0.98]'
                aria-label={t('closePreview')}
              >
                <Cross2Icon className='h-4 w-4' />
              </Button>
            </DialogClose>
          </div>
        </div>

        <div className='min-h-0 flex-1 overflow-hidden px-3 py-3 sm:px-5 sm:py-4'>
          {isText ? (
            <ScrollArea className='h-[min(78dvh,820px)] rounded-2xl bg-muted/20 ring-1 ring-foreground/[0.06]'>
              <pre className='p-5 text-sm leading-relaxed whitespace-pre-wrap'>
                {textContent || t('noTextYet')}
              </pre>
            </ScrollArea>
          ) : (
            <ChapterPageReaderView
              pages={visiblePages}
              layoutMode={layoutMode}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
