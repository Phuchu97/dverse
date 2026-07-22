import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { dashboardApi } from '@/lib/api'
import { cn } from '@/lib/utils'
import { BezelCard } from '@/components/cms/bezel-card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  chartYDomainMax,
  formatAxisDateLabel,
  formatCount,
} from '../lib/chart-data'
import { PAIRED_CHART_HEIGHT } from './dashboard-paired-chart-shell'

type UserActivityMode = 'dau' | 'mau'

type Props = {
  chartHeight?: number
}

export function DashboardUserActivityChart({
  chartHeight = PAIRED_CHART_HEIGHT,
}: Props) {
  const { t } = useTranslation('dashboard')
  const [mode, setMode] = useState<UserActivityMode>('dau')

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-user-activity'],
    queryFn: async () => (await dashboardApi.userSummary()).data,
  })

  const block = mode === 'dau' ? data?.dau : data?.mau

  const chartData = useMemo(
    () =>
      block?.points.map((p) => ({
        label: formatAxisDateLabel(p.date),
        value: p.value,
      })) ?? [],
    [block?.points]
  )

  const yMax = useMemo(
    () => chartYDomainMax(chartData.map((row) => row.value)),
    [chartData]
  )

  const statLabel =
    mode === 'dau' ? t('charts.dau.today') : t('charts.dau.mau')
  const legendLabel =
    mode === 'dau' ? t('charts.dau.legendDau') : t('charts.dau.legendMau')

  return (
    <BezelCard
      padding='sm'
      className='h-full'
      innerClassName='flex h-full flex-col gap-3 p-4 sm:p-5'
    >
      <div className='flex shrink-0 flex-wrap items-start justify-between gap-3'>
        <h2 className='text-sm font-semibold tracking-tight'>
          {t('charts.dau.titleShort')}
        </h2>
        <div className='flex flex-wrap items-center gap-2'>
          <div
            className='inline-flex items-center gap-1 rounded-full border border-border/55 bg-foreground/[0.02] p-1'
            role='group'
            aria-label={t('charts.dau.titleShort')}
          >
            {(['dau', 'mau'] as const).map((option) => (
              <button
                key={option}
                type='button'
                onClick={() => setMode(option)}
                className={cn(
                  'rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]',
                  mode === option
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {option === 'dau'
                  ? t('charts.dau.modeDau')
                  : t('charts.dau.modeMau')}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className='shrink-0 border-b border-border/40 pb-3'>
        {isLoading ? (
          <Skeleton className='h-[4.75rem] w-full max-w-[12rem] rounded-xl' />
        ) : (
          <div className='flex max-w-[12rem] flex-col justify-center rounded-xl bg-muted/40 px-3 py-2.5'>
            <p className='text-[10px] tracking-[0.12em] text-muted-foreground uppercase'>
              {statLabel}
            </p>
            <p className='mt-0.5 font-mono text-xl font-semibold tabular-nums'>
              {formatCount(block?.current ?? 0)}
            </p>
          </div>
        )}
      </div>

      <div className='shrink-0' style={{ height: chartHeight }}>
        {isLoading ? (
          <div className='h-full w-full animate-pulse rounded-xl bg-muted/30' />
        ) : !chartData.length ? (
          <div className='flex h-full items-center justify-center text-sm text-muted-foreground'>
            {t('charts.noData')}
          </div>
        ) : (
          <ResponsiveContainer width='100%' height={chartHeight}>
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray='3 3'
                vertical={false}
                stroke='var(--border)'
              />
              <XAxis
                dataKey='label'
                tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
                axisLine={false}
                tickLine={false}
                interval='preserveStartEnd'
                minTickGap={mode === 'mau' ? 56 : 24}
              />
              <YAxis
                domain={[0, yMax]}
                allowDecimals={false}
                tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                axisLine={false}
                tickLine={false}
                width={44}
                tickFormatter={(v) => formatCount(Number(v))}
              />
              <Tooltip
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <div className='rounded-xl border border-border/50 bg-card/95 px-3 py-2 shadow-lg backdrop-blur-md'>
                      <p className='mb-1 text-[11px] text-muted-foreground'>
                        {label}
                      </p>
                      <p className='font-mono text-sm font-semibold tabular-nums'>
                        {formatCount(Number(payload[0]?.value ?? 0))}
                      </p>
                    </div>
                  ) : null
                }
              />
              <Line
                type='monotone'
                dataKey='value'
                name={legendLabel}
                stroke='var(--chart-1)'
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </BezelCard>
  )
}
