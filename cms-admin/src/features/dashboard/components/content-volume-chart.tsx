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
import { BezelCard } from '@/components/cms/bezel-card'
import type { DashboardStats } from '@/lib/api/dashboard'
import { buildContentVolume } from '../lib/chart-data'
import { DashboardChartTooltip } from './dashboard-chart-tooltip'

type Props = {
  stats?: DashboardStats
}

export function ContentVolumeChart({ stats }: Props) {
  const data = stats ? buildContentVolume(stats) : []

  return (
    <BezelCard padding='sm' innerClassName='flex h-full flex-col p-5 sm:p-6'>
      <div className='mb-6 space-y-1'>
        <p className='text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground'>
          Catalog overview
        </p>
        <h2 className='text-lg font-semibold tracking-tight'>Content volume</h2>
        <p className='text-sm text-muted-foreground'>
          Relative scale of catalog entities currently in the CMS.
        </p>
      </div>

      {data.length === 0 ? (
        <div className='flex flex-1 items-center justify-center py-12 text-sm text-muted-foreground'>
          No catalog data yet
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
                tickFormatter={(v) => v.toLocaleString('en-US')}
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
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </BezelCard>
  )
}