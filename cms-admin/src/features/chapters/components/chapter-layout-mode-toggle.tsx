import { Columns2, Rows3 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

type LayoutMode = 'vertical' | 'horizontal'

type Props = {
  value: LayoutMode
  onChange: (mode: LayoutMode) => void
  className?: string
}

export function ChapterLayoutModeToggle({ value, onChange, className }: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'reader' })

  return (
    <div
      className={cn(
        'relative inline-grid grid-cols-2 gap-1 rounded-full bg-muted/40 p-1 ring-1 ring-foreground/[0.06]',
        className
      )}
      role='group'
      aria-label={t('readingLayout')}
    >
      <span
        aria-hidden='true'
        className={cn(
          'pointer-events-none absolute top-1 bottom-1 left-1 w-8 rounded-full bg-background shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
          'transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
          value === 'horizontal' && 'translate-x-[calc(100%+0.25rem)]'
        )}
      />
      <button
        type='button'
        className={cn(
          'relative z-10 flex h-8 w-8 items-center justify-center rounded-full transition-[color,transform] duration-300',
          'active:scale-[0.96]',
          value === 'vertical'
            ? 'text-foreground'
            : 'text-muted-foreground hover:text-foreground'
        )}
        onClick={() => onChange('vertical')}
        aria-label={t('verticalReading')}
        aria-pressed={value === 'vertical'}
      >
        <Rows3 className='h-4 w-4' />
      </button>
      <button
        type='button'
        className={cn(
          'relative z-10 flex h-8 w-8 items-center justify-center rounded-full transition-[color,transform] duration-300',
          'active:scale-[0.96]',
          value === 'horizontal'
            ? 'text-foreground'
            : 'text-muted-foreground hover:text-foreground'
        )}
        onClick={() => onChange('horizontal')}
        aria-label={t('horizontalReading')}
        aria-pressed={value === 'horizontal'}
      >
        <Columns2 className='h-4 w-4' />
      </button>
    </div>
  )
}

export type { LayoutMode }
