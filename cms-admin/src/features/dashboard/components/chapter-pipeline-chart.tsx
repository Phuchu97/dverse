import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { DashboardStats } from '@/lib/api/dashboard'
import { BezelCard } from '@/components/cms/bezel-card'
import { buildChapterPipeline, formatCount } from '../lib/chart-data'
import { DashboardChartTooltip } from './dashboard-chart-tooltip'

type Props = {
  stats?: DashboardStats
}

export function ChapterPipelineChart({ stats }: Props) {
  const { t } = useTranslation('dashboard')
  const { t: tc } = useTranslation('common')
  const rawData = stats ? buildChapterPipeline(stats) : []
  const data = useMemo(
    () =>
      rawData.map((item) => ({
        ...item,
        name: t(item.labelKey as never),
      })),
    [rawData, t]
  )
  const total = stats?.chapterCount ?? 0

  return (
    <BezelCard padding='sm' innerClassName='flex h-full flex-col p-5 sm:p-6'>
      <div className='mb-6 space-y-1'>
        <p className='text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase'>
          {t('charts.pipeline.eyebrow')}
        </p>
        <h2 className='text-lg font-semibold tracking-tight'>
          {t('charts.pipeline.title')}
        </h2>
        <p className='text-sm text-muted-foreground'>
          {t('charts.pipeline.description')}
        </p>
      </div>

      {data.length === 0 ? (
        <div className='flex flex-1 items-center justify-center py-12 text-sm text-muted-foreground'>
          {t('charts.pipeline.noData')}
        </div>
      ) : (
        <>
          <div className='relative mx-auto h-[220px] w-full max-w-[280px]'>
            <ResponsiveContainer width='100%' height='100%'>
              <PieChart>
                <Tooltip content={<DashboardChartTooltip />} />
                <Pie
                  data={data}
                  dataKey='value'
                  nameKey='name'
                  cx='50%'
                  cy='50%'
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {data.map((entry) => (
                    <Cell key={entry.key} fill={entry.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className='pointer-events-none absolute inset-0 flex flex-col items-center justify-center'>
              <span className='font-mono text-2xl font-semibold tabular-nums'>
                {formatCount(total)}
              </span>
              <span className='text-[11px] text-muted-foreground'>
                {tc('chaptersUnit')}
              </span>
            </div>
          </div>

          <ul className='mt-6 grid gap-2.5'>
            {data.map((item) => {
              const pct = total ? Math.round((item.value / total) * 100) : 0
              return (
                <li
                  key={item.key}
                  className='flex items-center justify-between gap-3 text-sm'
                >
                  <div className='flex min-w-0 items-center gap-2.5'>
                    <span
                      className='size-2.5 shrink-0 rounded-full'
                      style={{ backgroundColor: item.fill }}
                    />
                    <span className='truncate text-muted-foreground'>
                      {item.name}
                    </span>
                  </div>
                  <div className='flex items-baseline gap-2 font-mono tabular-nums'>
                    <span className='font-medium'>
                      {formatCount(item.value)}
                    </span>
                    <span className='text-xs text-muted-foreground'>
                      {pct}%
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </BezelCard>
  )
}
