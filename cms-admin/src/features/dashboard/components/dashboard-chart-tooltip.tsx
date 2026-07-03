type TooltipPayload = {
  name?: string
  value?: number
  color?: string
  payload?: { name?: string; value?: number }
}

type Props = {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string
  valueFormatter?: (value: number) => string
}

export function DashboardChartTooltip({
  active,
  payload,
  label,
  valueFormatter = (v) => v.toLocaleString('en-US'),
}: Props) {
  if (!active || !payload?.length) return null

  const item = payload[0]
  const name = item.name ?? item.payload?.name ?? label
  const value = item.value ?? item.payload?.value ?? 0

  return (
    <div className='rounded-xl border border-border/50 bg-card/95 px-3 py-2 shadow-lg backdrop-blur-md'>
      <p className='text-[11px] text-muted-foreground'>{name}</p>
      <p className='font-mono text-sm font-semibold tabular-nums'>{valueFormatter(value)}</p>
    </div>
  )
}
