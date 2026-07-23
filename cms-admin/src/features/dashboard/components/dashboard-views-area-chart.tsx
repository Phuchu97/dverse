import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AnalyticsDayPoint } from '@/lib/api/dashboard'
import { BezelCard } from '@/components/cms/bezel-card'
import { CHART_VIEWS, formatCount } from '../lib/chart-data'

function formatAxisDate(iso: string) {
  const [, month, day] = iso.split('-')
  if (!month || !day) return iso
  return `${day}/${month}`
}

type Props = {
  title: string
  days?: number
  loading?: boolean
  seriesPoints: AnalyticsDayPoint[]
  chapterPoints: AnalyticsDayPoint[]
  chartHeight?: number
}

export function DashboardViewsAreaChart({
  title,
  days = 14,
  loading,
  seriesPoints,
  chapterPoints,
  chartHeight = 260,
}: Props) {
  const { t } = useTranslation('dashboard')

  const chartData = useMemo(() => {
    return seriesPoints.map((point, index) => ({
      date: point.date,
      label: formatAxisDate(point.date),
      series: seriesPoints[index]?.value ?? 0,
      chapter: chapterPoints[index]?.value ?? 0,
    }))
  }, [seriesPoints, chapterPoints])

  const hasData = chartData.some(
    (row) => row.series > 0 || row.chapter > 0
  )

  return (
    <BezelCard
      padding='sm'
      className='lg:col-span-2'
      innerClassName='flex flex-col gap-3 p-4 sm:p-5'
    >
      <div className='flex flex-wrap items-start justify-between gap-2'>
        <h2 className='text-sm font-semibold tracking-tight'>{title}</h2>
        <span className='rounded-full border border-border/60 px-2.5 py-0.5 text-[11px] text-muted-foreground'>
          {t('charts.periodDays', { days })}
        </span>
      </div>

      {loading ? (
        <div
          className='w-full animate-pulse rounded-xl bg-muted/30'
          style={{ height: chartHeight }}
        />
      ) : !hasData ? (
        <div
          className='flex w-full items-center justify-center text-sm text-muted-foreground'
          style={{ height: chartHeight }}
        >
          {t('charts.noData')}
        </div>
      ) : (
        <ResponsiveContainer width='100%' height={chartHeight}>
          <AreaChart
            data={chartData}
            margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
          >
              <defs>
                <linearGradient id='chapterFill' x1='0' y1='0' x2='0' y2='1'>
                  <stop
                    offset='0%'
                    stopColor={CHART_VIEWS.chapter}
                    stopOpacity={0.28}
                  />
                  <stop
                    offset='100%'
                    stopColor={CHART_VIEWS.chapter}
                    stopOpacity={0}
                  />
                </linearGradient>
                <linearGradient id='seriesFill' x1='0' y1='0' x2='0' y2='1'>
                  <stop
                    offset='0%'
                    stopColor={CHART_VIEWS.series}
                    stopOpacity={0.12}
                  />
                  <stop
                    offset='100%'
                    stopColor={CHART_VIEWS.series}
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray='3 3'
                vertical={false}
                stroke='var(--border)'
              />
              <XAxis
                dataKey='label'
                tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                axisLine={false}
                tickLine={false}
                width={40}
                tickFormatter={(v) => formatCount(Number(v))}
              />
              <Tooltip content={<ViewsTooltip />} />
              <Legend
                verticalAlign='bottom'
                height={32}
                content={({ payload }) => (
                  <ul className='flex flex-wrap justify-center gap-x-5 gap-y-1 pt-2'>
                    {payload?.map((entry) => (
                      <li
                        key={entry.value}
                        className='flex items-center gap-2 text-xs text-muted-foreground'
                      >
                        <span
                          className='inline-block h-2.5 w-2.5 shrink-0 rounded-full'
                          style={{ backgroundColor: entry.color }}
                        />
                        {entry.value}
                      </li>
                    ))}
                  </ul>
                )}
              />
              <Area
                type='monotone'
                dataKey='chapter'
                name={t('charts.views.chapter')}
                stroke={CHART_VIEWS.chapter}
                strokeWidth={2}
                fill='url(#chapterFill)'
                dot={false}
                activeDot={{ r: 4, fill: CHART_VIEWS.chapter }}
              />
              <Area
                type='monotone'
                dataKey='series'
                name={t('charts.views.series')}
                stroke={CHART_VIEWS.series}
                strokeWidth={2.5}
                fill='url(#seriesFill)'
                dot={false}
                activeDot={{ r: 4, fill: CHART_VIEWS.series }}
              />
            </AreaChart>
          </ResponsiveContainer>
      )}
    </BezelCard>
  )
}

function ViewsTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: { value?: number; name?: string; color?: string }[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className='rounded-xl border border-border/50 bg-card/95 px-3 py-2 shadow-lg backdrop-blur-md'>
      <p className='mb-1 text-[11px] text-muted-foreground'>{label}</p>
      <ul className='grid gap-1'>
        {payload.map((item) => (
          <li
            key={item.name}
            className='flex items-center justify-between gap-4 text-sm'
          >
            <span className='flex items-center gap-2 text-muted-foreground'>
              <span
                className='inline-block h-2 w-2 shrink-0 rounded-full'
                style={{ backgroundColor: item.color }}
              />
              {item.name}
            </span>
            <span className='font-mono font-semibold tabular-nums'>
              {formatCount(Number(item.value ?? 0))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
