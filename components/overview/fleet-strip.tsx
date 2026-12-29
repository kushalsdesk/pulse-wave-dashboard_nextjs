import { formatNumber } from '@/lib/format'
import type { OverviewKpis } from '@/lib/store'
import { cn } from '@/lib/utils'

interface FleetStripProps {
  kpis: OverviewKpis
  counts: { checks: number; channels: number; incidents: number }
}

export function FleetStrip({ kpis, counts }: FleetStripProps) {
  const items: { label: string; value: string; tone?: string; wide?: boolean }[] = [
    { label: 'Env', value: 'production' },
    { label: 'Checks tracked', value: formatNumber(counts.checks) },
    { label: 'Alert routes', value: String(counts.channels), wide: true },
    {
      label: 'Open incidents',
      value: String(kpis.activeOutages),
      tone: kpis.activeOutages > 0 ? 'text-danger' : 'text-success',
    },
    { label: 'Data source', value: 'in-memory seed', wide: true },
  ]

  return (
    <div className="flex items-center gap-4 overflow-hidden border-b border-border pb-4">
      <span className="flex shrink-0 items-center gap-2 font-mono text-[12px] leading-4 tracking-[0.3px] text-primary uppercase">
        <span className="relative flex size-1.5" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
        </span>
        Telemetry
      </span>
      <dl className="flex min-w-0 flex-1 items-center gap-x-6 gap-y-1 overflow-x-auto font-mono text-[12px] leading-4 whitespace-nowrap [scrollbar-width:none]">
        {items.map((item) => (
          <div key={item.label} className={cn('flex items-center gap-2', item.wide && 'hidden md:flex')}>
            <dt className="tracking-[0.3px] text-ink-subtle uppercase">{item.label}</dt>
            <dd className={cn('text-ink-soft', item.tone)}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
