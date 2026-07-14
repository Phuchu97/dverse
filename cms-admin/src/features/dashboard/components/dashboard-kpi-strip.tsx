import { useTranslation } from 'react-i18next'
import type { DashboardStats } from '@/lib/api/dashboard'
import { Skeleton } from '@/components/ui/skeleton'
import { BezelCard } from '@/components/cms/bezel-card'
import { formatCount, publishRate } from '../lib/chart-data'

type Props = {
  stats?: DashboardStats
  loading?: boolean
}

export function DashboardKpiStrip({ stats, loading }: Props) {
  const { t } = useTranslation('dashboard')

  const kpiConfig = [
    {
      key: 'chapterCount' as const,
      label: t('kpi.totalChapters'),
      hint: t('kpi.totalChaptersHint'),
    },
    {
      key: 'publishedCount' as const,
      label: t('kpi.published'),
      hint: t('kpi.publishedHint'),
    },
    {
      key: 'publishRate' as const,
      label: t('kpi.publishRate'),
      hint: t('kpi.publishRateHint'),
    },
    {
      key: 'pendingCount' as const,
      label: t('kpi.pendingReview'),
      hint: t('kpi.pendingHint'),
    },
  ]

  if (loading || !stats) {
    return (
      <BezelCard padding='sm' innerClassName='p-0'>
        <div className='grid gap-px sm:grid-cols-2 xl:grid-cols-4'>
          {kpiConfig.map((item) => (
            <div key={item.key} className='px-5 py-5 sm:px-6 sm:py-6'>
              <Skeleton className='h-3 w-24 rounded-full' />
              <Skeleton className='mt-4 h-9 w-20 rounded-lg' />
              <Skeleton className='mt-3 h-3 w-32 rounded-full' />
            </div>
          ))}
        </div>
      </BezelCard>
    )
  }

  const rate = publishRate(stats)

  const values: Record<(typeof kpiConfig)[number]['key'], string> = {
    chapterCount: formatCount(stats.chapterCount),
    publishedCount: formatCount(stats.publishedCount),
    publishRate: `${rate}%`,
    pendingCount: formatCount(stats.pendingCount),
  }

  return (
    <div data-stagger-rows>
      <BezelCard padding='sm' innerClassName='overflow-hidden p-0'>
      <div className='grid divide-y divide-border/50 sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x'>
        {kpiConfig.map((item) => (
          <div
            key={item.key}
            className='px-5 py-5 transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-foreground/2 sm:px-6 sm:py-6'
          >
            <p className='text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase'>
              {item.label}
            </p>
            <p className='mt-3 font-mono text-[2rem] leading-none font-semibold tracking-tight tabular-nums'>
              {values[item.key]}
            </p>
            <p className='mt-2.5 max-w-[18ch] text-xs leading-relaxed text-muted-foreground/80'>
              {item.hint}
            </p>
          </div>
        ))}
      </div>
      </BezelCard>
    </div>
  )
}
