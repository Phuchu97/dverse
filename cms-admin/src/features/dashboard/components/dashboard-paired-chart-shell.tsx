import { useTranslation } from 'react-i18next'
import { BezelCard } from '@/components/cms/bezel-card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export const PAIRED_CHART_HEIGHT = 240
export const PAIRED_STATS_MIN_H = 'min-h-[4.75rem]'

export type PairedChartStat = {
  label: string
  value: string
}

type Props = {
  title: string
  days: number
  loading?: boolean
  stats?: PairedChartStat[]
  chartHeight?: number
  children: React.ReactNode
  className?: string
}

export function DashboardPairedChartShell({
  title,
  days,
  loading,
  stats,
  chartHeight = PAIRED_CHART_HEIGHT,
  children,
  className,
}: Props) {
  const { t } = useTranslation('dashboard')

  return (
    <BezelCard
      padding='sm'
      className={cn('h-full', className)}
      innerClassName='flex h-full flex-col gap-3 p-4 sm:p-5'
    >
      <div className='flex shrink-0 flex-wrap items-start justify-between gap-2'>
        <h2 className='text-sm font-semibold tracking-tight'>{title}</h2>
        <span className='rounded-full border border-border/60 px-2.5 py-0.5 text-[11px] text-muted-foreground'>
          {t('charts.periodDays', { days })}
        </span>
      </div>

      <div
        className={cn(
          'grid shrink-0 grid-cols-2 gap-3 border-b border-border/40 pb-3',
          PAIRED_STATS_MIN_H
        )}
      >
        {loading ? (
          <>
            <Skeleton className='h-full min-h-[3.5rem] rounded-xl' />
            <Skeleton className='h-full min-h-[3.5rem] rounded-xl' />
          </>
        ) : (
          (stats ?? [{ label: '—', value: '—' }, { label: '—', value: '—' }]).map(
            (stat) => (
              <div
                key={stat.label}
                className='flex flex-col justify-center rounded-xl bg-muted/40 px-3 py-2.5'
              >
                <p className='text-[10px] tracking-[0.12em] text-muted-foreground uppercase'>
                  {stat.label}
                </p>
                <p className='mt-0.5 font-mono text-xl font-semibold tabular-nums'>
                  {stat.value}
                </p>
              </div>
            )
          )
        )}
      </div>

      <div className='shrink-0' style={{ height: chartHeight }}>
        {children}
      </div>
    </BezelCard>
  )
}
