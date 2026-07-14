import { useRef, useState } from 'react'
import { CircleHelp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

function GuideExample({ children }: { children: string }) {
  return (
    <pre className='mt-2 overflow-x-auto rounded-md border bg-muted/40 px-3 py-2 font-mono text-xs leading-relaxed whitespace-pre-wrap'>
      {children}
    </pre>
  )
}

function GuideSection({
  title,
  body,
  example,
}: {
  title: string
  body: string
  example?: string
}) {
  return (
    <section className='space-y-1'>
      <h4 className='text-sm font-semibold'>{title}</h4>
      <p className='text-sm text-muted-foreground'>{body}</p>
      {example ? <GuideExample>{example}</GuideExample> : null}
    </section>
  )
}

export function ForbiddenWordsImportGuide() {
  const { t } = useTranslation('moderation', {
    keyPrefix: 'forbiddenWords.importGuide',
  })
  const [open, setOpen] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hovering = useRef(false)

  const notes = t('sections.notes.items', { returnObjects: true }) as string[]

  const show = () => {
    hovering.current = true
    if (closeTimer.current) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
    setOpen(true)
  }

  const hide = () => {
    hovering.current = false
    if (closeTimer.current) clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => {
      if (!hovering.current) setOpen(false)
    }, 150)
  }

  return (
    <div className='relative inline-flex'>
      <button
        type='button'
        aria-label={t('ariaLabel')}
        aria-expanded={open}
        className={cn(
          'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border',
          'bg-muted/30 text-muted-foreground transition-colors',
          'hover:border-primary/40 hover:bg-muted hover:text-foreground',
          'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
        )}
        onMouseEnter={show}
        onMouseLeave={hide}
        onPointerDown={(e) => e.preventDefault()}
      >
        <CircleHelp className='h-4 w-4' />
      </button>

      {open ? (
        <div
          role='tooltip'
          className={cn(
            'absolute start-0 top-full z-[100] mt-2 w-[min(24rem,calc(100vw-3rem))]',
            'max-h-72 overflow-y-auto overscroll-contain rounded-md border bg-popover p-4',
            'text-popover-foreground shadow-md'
          )}
          onMouseEnter={show}
          onMouseLeave={hide}
          onWheel={(e) => e.stopPropagation()}
        >
          <div className='space-y-4'>
            <div>
              <h3 className='text-sm font-semibold'>{t('title')}</h3>
              <p className='mt-1 text-sm text-muted-foreground'>{t('intro')}</p>
            </div>

            <GuideSection
              title={t('sections.paste.title')}
              body={t('sections.paste.body')}
              example={t('sections.paste.example')}
            />

            <GuideSection
              title={t('sections.txt.title')}
              body={t('sections.txt.body')}
              example={t('sections.txt.example')}
            />

            <GuideSection
              title={t('sections.csv.title')}
              body={t('sections.csv.body')}
              example={t('sections.csv.example')}
            />

            <GuideSection
              title={t('sections.excel.title')}
              body={t('sections.excel.body')}
            />

            <section className='space-y-2'>
              <h4 className='text-sm font-semibold'>
                {t('sections.notes.title')}
              </h4>
              <ul className='list-disc space-y-1 ps-4 text-sm text-muted-foreground'>
                {Array.isArray(notes) &&
                  notes.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </section>
          </div>
        </div>
      ) : null}
    </div>
  )
}
