import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { DashboardStats } from '@/lib/api/dashboard'
import { BezelCard } from '@/components/cms/bezel-card'
import { buildContentVolume, formatCount } from '../lib/chart-data'
import { DashboardChartTooltip } from './dashboard-chart-tooltip'

type Props = {
  stats?: DashboardStats
}

export function ContentVolumeChart({ stats }: Props) {
  const { t } = useTranslation('dashboard')
  const rawData = stats ? buildContentVolume(stats) : []
  const data = useMemo(
    () =>
      rawData.map((item) => ({
        ...item,
        name: t(item.labelKey as never),
      })),
    [rawData, t]
  )

  return (
    <BezelCard padding='sm' innerClassName='flex h-full flex-col p-5 sm:p-6'>
      <div className='mb-6 space-y-1'>
        <p className='text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase'>
          {t('charts.volume.eyebrow')}
        </p>
        <h2 className='text-lg font-semibold tracking-tight'>
          {t('charts.volume.title')}
        </h2>
        <p className='text-sm text-muted-foreground'>
          {t('charts.volume.description')}
        </p>
      </div>

      {data.length === 0 ? (
        <div className='flex flex-1 items-center justify-center py-12 text-sm text-muted-foreground'>
          {t('charts.volume.noData')}
        </div>
      ) : (
        <div className='h-[280px] w-full'>
          <ResponsiveContainer width='100%' height='100%'>
            <BarChart
              data={data}
              layout='vertical'
              margin={{ top: 4, right: 8, left: 4, bottom: 4 }}
              barCategoryGap='28%'
            >
              <CartesianGrid
                horizontal={false}
                stroke='var(--border)'
                strokeOpacity={0.55}
              />
              <XAxis
                type='number'
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                tickFormatter={(v) => formatCount(Number(v))}
              />
              <YAxis
                type='category'
                dataKey='name'
                width={88}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: 'var(--foreground)', fillOpacity: 0.04 }}
                content={<DashboardChartTooltip />}
              />
              <Bar dataKey='value' radius={[0, 6, 6, 0]} maxBarSize={22}>
                {data.map((entry) => (
                  <Cell key={entry.key} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </BezelCard>
  )
}
