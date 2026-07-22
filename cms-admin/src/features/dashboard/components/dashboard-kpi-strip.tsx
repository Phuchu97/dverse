import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AnalyticsKpiSummary } from '@/lib/api/dashboard'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { BezelCard } from '@/components/cms/bezel-card'
import { formatCount } from '../lib/chart-data'
import { DashboardSparkline } from './dashboard-sparkline'

type Props = {
  data?: AnalyticsKpiSummary
  loading?: boolean
  globalUsers?: boolean
}

type KpiKey = keyof AnalyticsKpiSummary

const CARD_INNER = 'relative overflow-hidden p-4 sm:p-5'

function KpiCardSkeleton() {
  return (
    <>
      <Skeleton className='h-2.5 w-[7.5rem] max-w-[85%] rounded-full' />
      <div className='mt-2 flex items-end justify-between gap-3'>
        <div className='min-w-0 flex-1'>
          <Skeleton className='h-8 w-[5.5rem] rounded-md sm:h-9' />
          <Skeleton className='mt-1.5 h-5 w-[3.75rem] rounded-full' />
        </div>
        <Skeleton className='h-6 w-16 shrink-0 rounded-sm' />
      </div>
    </>
  )
}

function DeltaBadge({ delta }: { delta?: number | null }) {
  if (delta == null) return null
  const positive = delta >= 0
  const Icon = positive ? ArrowUpRight : ArrowDownRight

  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums',
        positive
          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
      )}
    >
      <Icon className='h-3 w-3' />
      {Math.abs(delta).toLocaleString('vi-VN', {
        maximumFractionDigits: 1,
      })}
      %
    </span>
  )
}

export function DashboardKpiStrip({ data, loading, globalUsers }: Props) {
  const { t } = useTranslation('dashboard')

  const items: {
    key: KpiKey
    label: string
    color: string
    invertDelta?: boolean
  }[] = [
    {
      key: 'totalReads',
      label: t('kpi.totalReads'),
      color: 'var(--chart-1)',
    },
    {
      key: 'publishedChapters',
      label: t('kpi.publishedChapters'),
      color: 'var(--chart-2)',
    },
    {
      key: 'pendingReview',
      label: t('kpi.pendingReview'),
      color: 'var(--chart-3)',
      invertDelta: true,
    },
    {
      key: 'activeUsers',
      label: globalUsers ? t('kpi.activeUsers') : t('kpi.activeReaders'),
      color: 'var(--chart-1)',
    },
  ]

  if (loading || !data) {
    return (
      <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        {items.map((item) => (
          <BezelCard key={item.key} padding='sm' innerClassName={CARD_INNER}>
            <KpiCardSkeleton />
          </BezelCard>
        ))}
      </div>
    )
  }

  return (
    <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4' data-stagger-rows>
      {items.map((item) => {
        const metric = data[item.key]
        const delta =
          item.invertDelta && metric.delta != null
            ? -metric.delta
            : metric.delta

        return (
          <BezelCard
            key={item.key}
            padding='sm'
            innerClassName={CARD_INNER}
          >
            <p className='text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase'>
              {item.label}
            </p>
            <div className='mt-2 flex items-end justify-between gap-3'>
              <div className='min-w-0'>
                <p className='font-mono text-2xl font-semibold tracking-tight tabular-nums sm:text-[1.75rem]'>
                  {formatCount(metric.value)}
                </p>
                <div className='mt-1.5 min-h-5'>
                  <DeltaBadge delta={delta} />
                </div>
              </div>
              <DashboardSparkline
                points={metric.sparkline}
                color={item.color}
                className='h-6 w-16 shrink-0 opacity-80'
              />
            </div>
          </BezelCard>
        )
      })}
    </div>
  )
}
