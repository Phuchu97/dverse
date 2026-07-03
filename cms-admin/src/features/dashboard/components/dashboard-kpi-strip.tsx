import { BezelCard } from '@/components/cms/bezel-card'
import { Skeleton } from '@/components/ui/skeleton'
import type { DashboardStats } from '@/lib/api/dashboard'
import { formatCount, publishRate } from '../lib/chart-data'

type Props = {
  stats?: DashboardStats
  loading?: boolean
}

const KPI_CONFIG = [
  { key: 'chapterCount', label: 'Total chapters' },
  { key: 'publishedCount', label: 'Published' },
  { key: 'publishRate', label: 'Publish rate' },
  { key: 'pendingCount', label: 'Pending review' },
] as const

export function DashboardKpiStrip({ stats, loading }: Props) {
  if (loading || !stats) {
    return (
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {KPI_CONFIG.map((item) => (
          <Skeleton key={item.key} className='h-[5.5rem] rounded-[1.75rem]' />
        ))}
      </div>
    )
  }

  const rate = publishRate(stats)

  const values: Record<(typeof KPI_CONFIG)[number]['key'], string> = {
    chapterCount: formatCount(stats.chapterCount),
    publishedCount: formatCount(stats.publishedCount),
    publishRate: `${rate}%`,
    pendingCount: formatCount(stats.pendingCount),
  }

  return (
    <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4' data-stagger-rows>
      {KPI_CONFIG.map((item) => (
        <BezelCard key={item.key} padding='sm' innerClassName='px-5 py-4'>
          <p className='text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground'>
            {item.label}
          </p>
          <p className='mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums'>
            {values[item.key]}
          </p>
        </BezelCard>
      ))}
    </div>
  )
}
