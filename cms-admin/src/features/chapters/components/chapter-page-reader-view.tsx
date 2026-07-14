import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '@radix-ui/react-icons'
import { useTranslation } from 'react-i18next'
import { resolveMediaUrl } from '@/lib/media-url'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import type { LayoutMode } from './chapter-layout-mode-toggle'

export type ReaderPage = {
  id: string
  imageUrl: string
  pageNumber?: number
}

type Props = {
  pages: ReaderPage[]
  layoutMode: LayoutMode
  className?: string
  imageClassName?: string
}

const VIEWPORT_HEIGHT = 'min-h-[min(78dvh,820px)]'
const PANEL_TRANSITION =
  'transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]'
const IMAGE_CLASS =
  'block max-h-[min(72dvh,760px)] w-auto max-w-full object-contain transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]'

export function ChapterPageReaderView({
  pages,
  layoutMode,
  className,
  imageClassName,
}: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'reader' })
  const verticalRef = useRef<HTMLDivElement>(null)
  const horizontalRef = useRef<HTMLDivElement>(null)
  const activePageRef = useRef(0)
  const [canGoPrev, setCanGoPrev] = useState(false)
  const [canGoNext, setCanGoNext] = useState(false)
  const [activePage, setActivePage] = useState(0)

  activePageRef.current = activePage

  const updateVerticalScrollState = useCallback(() => {
    const viewport = verticalRef.current
    if (!viewport) return

    const items = viewport.querySelectorAll<HTMLElement>('[data-reader-page]')
    if (!items.length) return

    const viewportTop = viewport.scrollTop
    const viewportCenter = viewportTop + viewport.clientHeight / 2
    let index = 0

    items.forEach((item, i) => {
      const itemCenter = item.offsetTop + item.offsetHeight / 2
      if (itemCenter <= viewportCenter + 8) index = i
    })

    setActivePage(index)
  }, [])

  const updateHorizontalScrollState = useCallback(() => {
    const viewport = horizontalRef.current
    if (!viewport) return

    const { scrollLeft, clientWidth, scrollWidth } = viewport
    setCanGoPrev(scrollLeft > 8)
    setCanGoNext(scrollLeft + clientWidth < scrollWidth - 8)

    if (clientWidth > 0) {
      const index = Math.min(
        pages.length - 1,
        Math.max(0, Math.round(scrollLeft / clientWidth))
      )
      setActivePage(index)
    }
  }, [pages.length])

  useEffect(() => {
    if (layoutMode !== 'vertical') return
    const viewport = verticalRef.current
    if (!viewport) return

    updateVerticalScrollState()
    viewport.addEventListener('scroll', updateVerticalScrollState, {
      passive: true,
    })
    const observer = new ResizeObserver(updateVerticalScrollState)
    observer.observe(viewport)

    return () => {
      viewport.removeEventListener('scroll', updateVerticalScrollState)
      observer.disconnect()
    }
  }, [layoutMode, pages.length, updateVerticalScrollState])

  useEffect(() => {
    if (layoutMode !== 'horizontal') return
    const viewport = horizontalRef.current
    if (!viewport) return

    updateHorizontalScrollState()
    viewport.addEventListener('scroll', updateHorizontalScrollState, {
      passive: true,
    })
    const observer = new ResizeObserver(updateHorizontalScrollState)
    observer.observe(viewport)

    return () => {
      viewport.removeEventListener('scroll', updateHorizontalScrollState)
      observer.disconnect()
    }
  }, [layoutMode, pages.length, updateHorizontalScrollState])

  useEffect(() => {
    const index = activePageRef.current

    if (layoutMode === 'horizontal') {
      const viewport = horizontalRef.current
      if (viewport && viewport.clientWidth > 0) {
        viewport.scrollTo({ left: index * viewport.clientWidth })
        updateHorizontalScrollState()
      }
      return
    }

    const viewport = verticalRef.current
    const target =
      viewport?.querySelectorAll<HTMLElement>('[data-reader-page]')[index]
    if (viewport && target) {
      viewport.scrollTo({ top: Math.max(0, target.offsetTop - 12) })
      updateVerticalScrollState()
    }
  }, [layoutMode, updateHorizontalScrollState, updateVerticalScrollState])

  const scrollHorizontal = (direction: 'prev' | 'next') => {
    const viewport = horizontalRef.current
    if (!viewport) return

    const pageWidth = viewport.clientWidth
    if (!pageWidth) return

    const currentIndex = Math.min(
      pages.length - 1,
      Math.max(0, Math.round(viewport.scrollLeft / pageWidth))
    )
    const nextIndex =
      direction === 'next'
        ? Math.min(currentIndex + 1, pages.length - 1)
        : Math.max(currentIndex - 1, 0)

    viewport.scrollTo({
      left: nextIndex * pageWidth,
      behavior: 'smooth',
    })
  }

  if (!pages.length) {
    return (
      <p className='py-12 text-center text-sm text-muted-foreground'>
        {t('noPagesYet')}
      </p>
    )
  }

  const isVertical = layoutMode === 'vertical'
  const isHorizontal = layoutMode === 'horizontal'

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className={cn('relative', VIEWPORT_HEIGHT)}>
        <div
          ref={verticalRef}
          className={cn(
            'absolute inset-0 overflow-y-auto overscroll-contain',
            PANEL_TRANSITION,
            isVertical
              ? 'z-10 translate-y-0 opacity-100'
              : 'pointer-events-none z-0 translate-y-2 opacity-0'
          )}
          aria-hidden={!isVertical}
        >
          <ul className='mx-auto flex w-full max-w-5xl flex-col items-center gap-4 py-1'>
            {pages.map((page, index) => (
              <li
                key={page.id}
                data-reader-page
                className='flex w-full justify-center'
              >
                <img
                  src={resolveMediaUrl(page.imageUrl)}
                  alt={t('pageAlt', { number: page.pageNumber ?? index + 1 })}
                  className={cn(
                    IMAGE_CLASS,
                    isVertical
                      ? 'scale-100 opacity-100'
                      : 'scale-[0.98] opacity-0',
                    imageClassName
                  )}
                  loading='lazy'
                />
              </li>
            ))}
          </ul>
        </div>

        <div
          className={cn(
            'absolute inset-0',
            PANEL_TRANSITION,
            isHorizontal
              ? 'z-10 translate-y-0 opacity-100'
              : 'pointer-events-none z-0 -translate-y-2 opacity-0'
          )}
          aria-hidden={!isHorizontal}
        >
          <div className='relative h-full'>
            <Button
              type='button'
              variant='secondary'
              size='icon'
              className={cn(
                'absolute top-1/2 left-2 z-10 h-10 w-10 -translate-y-1/2 rounded-full shadow-md transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]',
                !canGoPrev && 'pointer-events-none opacity-0'
              )}
              disabled={!canGoPrev}
              onClick={() => scrollHorizontal('prev')}
              aria-label={t('previousPage')}
              tabIndex={isHorizontal ? 0 : -1}
            >
              <ChevronLeftIcon className='h-5 w-5' />
            </Button>

            <div
              ref={horizontalRef}
              className={cn(
                'flex h-full snap-x snap-mandatory overflow-x-scroll scroll-smooth',
                '[scrollbar-gutter:stable] [scrollbar-width:thin]',
                '[&::-webkit-scrollbar]:h-2.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-foreground/20 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-foreground/[0.04]'
              )}
            >
              {pages.map((page, index) => (
                <div
                  key={page.id}
                  data-reader-page
                  className='flex h-full min-w-full shrink-0 snap-center items-center justify-center px-4 sm:px-6'
                >
                  <img
                    src={resolveMediaUrl(page.imageUrl)}
                    alt={t('pageAlt', { number: page.pageNumber ?? index + 1 })}
                    className={cn(
                      IMAGE_CLASS,
                      isHorizontal
                        ? 'scale-100 opacity-100'
                        : 'scale-[0.98] opacity-0',
                      imageClassName
                    )}
                    loading='lazy'
                  />
                </div>
              ))}
            </div>

            <Button
              type='button'
              variant='secondary'
              size='icon'
              className={cn(
                'absolute top-1/2 right-2 z-10 h-10 w-10 -translate-y-1/2 rounded-full shadow-md transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]',
                !canGoNext && 'pointer-events-none opacity-0'
              )}
              disabled={!canGoNext}
              onClick={() => scrollHorizontal('next')}
              aria-label={t('nextPage')}
              tabIndex={isHorizontal ? 0 : -1}
            >
              <ChevronRightIcon className='h-5 w-5' />
            </Button>
          </div>
        </div>
      </div>

      <div className='flex items-center justify-between gap-3 px-2 text-xs text-muted-foreground transition-opacity duration-500'>
        <p className='transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]'>
          {isVertical ? t('scrollVerticalHint') : t('scrollHorizontalHint')}
        </p>
        <p className='shrink-0 font-mono text-[11px] tabular-nums'>
          {activePage + 1} / {pages.length}
        </p>
      </div>
    </div>
  )
}
