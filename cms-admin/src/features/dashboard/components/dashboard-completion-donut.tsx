import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { AnalyticsCompletionRate } from '@/lib/api/dashboard'
import { BezelCard } from '@/components/cms/bezel-card'
import { formatCount } from '../lib/chart-data'

type Props = {
  title: string
  days?: number
  loading?: boolean
  data?: AnalyticsCompletionRate
}

export function DashboardCompletionDonut({
  title,
  days = 14,
  loading,
  data,
}: Props) {
  const { t } = useTranslation('dashboard')

  const segments = useMemo(() => {
    if (!data || data.completed + data.incomplete === 0) return []
    return [
      {
        key: 'completed',
        name: t('charts.completion.completed'),
        value: data.completed,
        pct: Math.round(data.completedPct),
        color: 'var(--chart-1)',
      },
      {
        key: 'incomplete',
        name: t('charts.completion.incomplete'),
        value: data.incomplete,
        pct: Math.round(data.incompletePct),
        color: 'var(--chart-4)',
      },
    ]
  }, [data, t])

  const centerPct = data ? Math.round(data.completedPct) : 0

  return (
    <BezelCard padding='sm' innerClassName='flex h-full flex-col gap-3 p-4 sm:p-5'>
      <div className='flex items-start justify-between gap-2'>
        <h2 className='text-sm font-semibold tracking-tight'>{title}</h2>
        <span className='shrink-0 rounded-full border border-border/60 px-2.5 py-0.5 text-[11px] text-muted-foreground'>
          {t('charts.periodDays', { days })}
        </span>
      </div>

      {loading ? (
        <div className='min-h-[220px] flex-1 animate-pulse rounded-xl bg-muted/30' />
      ) : !segments.length ? (
        <div className='flex min-h-[220px] flex-1 items-center justify-center text-sm text-muted-foreground'>
          {t('charts.noData')}
        </div>
      ) : (
        <>
          <div className='relative min-h-[200px] flex-1'>
            <ResponsiveContainer width='100%' height='100%'>
              <PieChart>
                <Pie
                  data={segments}
                  dataKey='value'
                  nameKey='name'
                  cx='50%'
                  cy='50%'
                  innerRadius='58%'
                  outerRadius='82%'
                  paddingAngle={3}
                  stroke='var(--card)'
                  strokeWidth={2}
                >
                  {segments.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CompletionTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className='pointer-events-none absolute inset-0 flex flex-col items-center justify-center'>
              <p className='font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground'>
                {t('charts.completion.rateLabel')}
              </p>
              <p className='mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums'>
                {centerPct}%
              </p>
            </div>
          </div>

          <ul className='grid gap-2 border-t border-border/40 pt-3'>
            {segments.map((item) => (
              <li
                key={item.key}
                className='flex items-center justify-between gap-3 text-xs'
              >
                <span className='flex min-w-0 items-center gap-2'>
                  <span
                    className='h-2 w-2 shrink-0 rounded-full'
                    style={{ backgroundColor: item.color }}
                  />
                  <span className='truncate text-muted-foreground'>
                    {item.name}
                  </span>
                </span>
                <span className='shrink-0 font-mono tabular-nums text-foreground'>
                  {formatCount(item.value)}
                  <span className='ms-1.5 text-muted-foreground'>
                    ({item.pct}%)
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </BezelCard>
  )
}

function CompletionTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: { name?: string; value?: number }[]
}) {
  if (!active || !payload?.length) return null
  const item = payload[0]
  return (
    <div className='rounded-xl border border-border/50 bg-card/95 px-3 py-2 shadow-lg backdrop-blur-md'>
      <p className='text-[11px] text-muted-foreground'>{item.name}</p>
      <p className='font-mono text-sm font-semibold tabular-nums'>
        {formatCount(Number(item.value ?? 0))}
      </p>
    </div>
  )
}
