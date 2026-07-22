import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AnalyticsDayPoint } from '@/lib/api/dashboard'
import { BezelCard } from '@/components/cms/bezel-card'
import {
  buildMergedChartData,
  CHART_COLORS,
  chartYDomainMax,
  formatAxisDateLabel,
  formatCount,
} from '../lib/chart-data'

type SeriesLine = {
  key: string
  label: string
  color?: string
  dashed?: boolean
}

type Props = {
  title: string
  loading?: boolean
  days?: number
  points: AnalyticsDayPoint[]
  series?: SeriesLine[]
  seriesData?: Record<string, AnalyticsDayPoint[]>
  mode?: 'line' | 'grouped-bars'
  emptyLabel?: string
  chartHeight?: number
}

export function DashboardTrendChart({
  title,
  loading,
  days = 14,
  points,
  series = [],
  seriesData,
  mode = 'line',
  emptyLabel,
  chartHeight = 280,
}: Props) {
  const { t } = useTranslation('dashboard')

  const chartData = useMemo(() => {
    if (seriesData && series.length > 0) {
      return buildMergedChartData(
        points,
        series.map((s) => s.key),
        seriesData
      )
    }
    return points.map((point) => ({
      date: point.date,
      label: formatAxisDateLabel(point.date),
      value: point.value,
    }))
  }, [points, series, seriesData])

  const yMax = useMemo(() => {
    const values: number[] = []
    for (const row of chartData) {
      if (series.length > 0) {
        for (const s of series) {
          values.push(Number(row[s.key] ?? 0))
        }
      } else {
        values.push(Number(row.value ?? 0))
      }
    }
    return chartYDomainMax(values)
  }, [chartData, series])

  const hasData = chartData.some((row) =>
    series.length
      ? series.some((s) => Number(row[s.key] ?? 0) > 0)
      : Number(row.value ?? 0) > 0
  )

  return (
    <BezelCard padding='sm' innerClassName='flex flex-col gap-3 p-4 sm:p-5'>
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
          {emptyLabel ?? t('charts.noData')}
        </div>
      ) : mode === 'grouped-bars' && series.length > 0 ? (
        <ResponsiveContainer width='100%' height={chartHeight}>
          <BarChart
            data={chartData}
            margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
            barCategoryGap='20%'
            barGap={2}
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
              minTickGap={24}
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
            <Tooltip content={<DashboardMultiTooltip />} />
            <Legend
              verticalAlign='bottom'
              height={28}
              formatter={(value) => (
                <span className='text-xs text-muted-foreground'>{value}</span>
              )}
            />
            {series.map((s, index) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={s.color ?? CHART_COLORS[index % CHART_COLORS.length]}
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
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
              minTickGap={24}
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
            <Tooltip content={<DashboardMultiTooltip />} />
            <Legend
              verticalAlign='bottom'
              height={28}
              formatter={(value) => (
                <span className='text-xs text-muted-foreground'>{value}</span>
              )}
            />
            {series.length === 0 ? (
              <Line
                type='monotone'
                dataKey='value'
                name={t('charts.dau.legend')}
                stroke={CHART_COLORS[0]}
                strokeWidth={2}
                dot={{ r: 3, fill: CHART_COLORS[0] }}
                activeDot={{ r: 4 }}
              />
            ) : (
              series.map((s, index) => (
                <Line
                  key={s.key}
                  type='monotone'
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color ?? CHART_COLORS[index % CHART_COLORS.length]}
                  strokeWidth={2}
                  strokeDasharray={s.dashed ? '6 4' : undefined}
                  dot={{
                    r: 3,
                    fill: s.color ?? CHART_COLORS[index % CHART_COLORS.length],
                  }}
                  activeDot={{ r: 4 }}
                />
              ))
            )}
          </LineChart>
        </ResponsiveContainer>
      )}
    </BezelCard>
  )
}

function DashboardMultiTooltip({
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
            <span className='text-muted-foreground'>{item.name}</span>
            <span className='font-mono font-semibold tabular-nums'>
              {formatCount(Number(item.value ?? 0))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
