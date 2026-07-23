import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AnalyticsDayPoint, AnalyticsOutputTrend } from '@/lib/api/dashboard'
import {
  buildMergedChartData,
  CHART_OUTPUT,
  chartYDomainMax,
  formatCount,
  sumPoints,
} from '../lib/chart-data'
import {
  DashboardPairedChartShell,
  PAIRED_CHART_HEIGHT,
} from './dashboard-paired-chart-shell'

type Props = {
  days?: number
  loading?: boolean
  data?: AnalyticsOutputTrend
  chartHeight?: number
}

export function DashboardOutputChart({
  days = 14,
  loading,
  data,
  chartHeight = PAIRED_CHART_HEIGHT,
}: Props) {
  const { t } = useTranslation('dashboard')

  const uploads = data?.uploads ?? []
  const approved = data?.approved ?? []
  const series = [
    {
      key: 'uploads',
      label: t('charts.output.uploads'),
      color: CHART_OUTPUT.uploads,
    },
    {
      key: 'approved',
      label: t('charts.output.approved'),
      color: CHART_OUTPUT.approved,
    },
  ]

  const chartData = useMemo(
    () =>
      buildMergedChartData(uploads, ['uploads', 'approved'], {
        uploads,
        approved,
      }),
    [uploads, approved]
  )

  const yMax = useMemo(() => {
    const values: number[] = []
    for (const row of chartData) {
      values.push(Number(row.uploads ?? 0), Number(row.approved ?? 0))
    }
    return chartYDomainMax(values)
  }, [chartData])

  const hasData = chartData.some(
    (row) => Number(row.uploads ?? 0) > 0 || Number(row.approved ?? 0) > 0
  )

  const stats = [
    {
      label: t('charts.output.totalUploads'),
      value: formatCount(sumPoints(uploads)),
    },
    {
      label: t('charts.output.totalApproved'),
      value: formatCount(sumPoints(approved)),
    },
  ]

  return (
    <DashboardPairedChartShell
      title={t('charts.output.titleShort')}
      days={days}
      loading={loading}
      stats={stats}
      chartHeight={chartHeight}
    >
      {loading ? (
        <div className='h-full w-full animate-pulse rounded-xl bg-muted/30' />
      ) : !hasData ? (
        <div className='flex h-full items-center justify-center text-sm text-muted-foreground'>
          {t('charts.noData')}
        </div>
      ) : (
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
            <Tooltip content={<OutputTooltip />} />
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
                        className='inline-block h-2.5 w-2.5 shrink-0 rounded-sm'
                        style={{ backgroundColor: entry.color }}
                      />
                      {entry.value}
                    </li>
                  ))}
                </ul>
              )}
            />
            {series.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={s.color}
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </DashboardPairedChartShell>
  )
}

function OutputTooltip({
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
                className='inline-block h-2 w-2 shrink-0 rounded-sm'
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
