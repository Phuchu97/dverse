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
import { CHART_COLORS, formatCount } from '../lib/chart-data'

function formatAxisDate(iso: string) {
  const [, month, day] = iso.split('-')
  if (!month || !day) return iso
  return `${day}/${month}`
}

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
}: Props) {
  const { t } = useTranslation('dashboard')

  const chartData = useMemo(() => {
    return points.map((point, index) => {
      const row: Record<string, string | number> = {
        date: point.date,
        label: formatAxisDate(point.date),
      }
      if (seriesData) {
        for (const s of series) {
          row[s.key] = seriesData[s.key]?.[index]?.value ?? 0
        }
      } else {
        row.value = point.value
      }
      return row
    })
  }, [points, series, seriesData])

  const hasData = chartData.some((row) =>
    series.length
      ? series.some((s) => Number(row[s.key] ?? 0) > 0)
      : Number(row.value ?? 0) > 0
  )

  return (
    <BezelCard padding='sm' innerClassName='flex flex-col gap-4 p-5 sm:p-6'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <h2 className='text-base font-semibold tracking-tight'>{title}</h2>
        <span className='rounded-full border border-border/60 px-3 py-1 text-xs text-muted-foreground'>
          {t('charts.periodDays', { days })}
        </span>
      </div>

      {loading ? (
        <div className='h-[280px] animate-pulse rounded-xl bg-muted/30' />
      ) : !hasData ? (
        <div className='flex h-[280px] items-center justify-center text-sm text-muted-foreground'>
          {emptyLabel ?? t('charts.noData')}
        </div>
      ) : mode === 'grouped-bars' && series.length > 0 ? (
        <div className='h-[280px] w-full'>
          <ResponsiveContainer width='100%' height='100%'>
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              barCategoryGap='28%'
              barGap={4}
            >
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
                  maxBarSize={22}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className='h-[280px] w-full'>
          <ResponsiveContainer width='100%' height='100%'>
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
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
        </div>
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
