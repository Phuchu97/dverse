import { formatCount } from '../lib/chart-data'

type TooltipProps = {
  active?: boolean
  payload?: { value?: number; name?: string }[]
}

type Props = {
  active?: boolean
  payload?: TooltipProps['payload']
  valueFormatter?: (value: number) => string
}

export function DashboardChartTooltip({
  active,
  payload,
  valueFormatter = formatCount,
}: Props) {
  if (!active || !payload?.length) return null
  const item = payload[0]
  const value = item?.value ?? 0
  const name = item?.name ?? ''

  return (
    <div className='rounded-xl border border-border/50 bg-card/95 px-3 py-2 shadow-lg backdrop-blur-md'>
      <p className='text-[11px] text-muted-foreground'>{name}</p>
      <p className='font-mono text-sm font-semibold tabular-nums'>
        {valueFormatter(value)}
      </p>
    </div>
  )
}
