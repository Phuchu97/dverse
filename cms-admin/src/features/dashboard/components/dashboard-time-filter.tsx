import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

const RANGES = [7, 14, 30] as const

type DashboardTimeFilterProps = {
  days: number
  onChange: (days: number) => void
}

export function DashboardTimeFilter({ days, onChange }: DashboardTimeFilterProps) {
  const { t } = useTranslation('dashboard')

  const labels: Record<(typeof RANGES)[number], string> = {
    7: t('filters.last7Days'),
    14: t('filters.last14Days'),
    30: t('filters.last30Days'),
  }

  return (
    <div
      className='inline-flex items-center gap-1 rounded-full border border-border/55 bg-foreground/[0.02] p-1'
      role='group'
      aria-label={t('filters.range')}
    >
      {RANGES.map((range) => (
        <button
          key={range}
          type='button'
          onClick={() => onChange(range)}
          className={cn(
            'rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]',
            days === range
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {labels[range]}
        </button>
      ))}
    </div>
  )
}
