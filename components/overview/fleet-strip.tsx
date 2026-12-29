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
    <div className="flex items-center gap-4 overflow-hidden rounded-[8px] border border-border bg-surface/60 px-4 py-2.5">
      <span className="flex shrink-0 items-center gap-2 font-mono text-[11px] leading-4 font-semibold tracking-[0.06em] text-primary uppercase">
        <span className="relative flex size-1.5" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex size-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" />
        </span>
        Telemetry
      </span>
      <dl className="flex min-w-0 flex-1 items-center gap-x-6 gap-y-1 overflow-x-auto font-mono text-[11.5px] leading-4 whitespace-nowrap [scrollbar-width:none]">
        {items.map((item) => (
          <div key={item.label} className={cn('flex items-center gap-2', item.wide && 'hidden md:flex')}>
            <dt className="font-medium tracking-[0.04em] text-ink-muted uppercase">{item.label}</dt>
            <dd className={cn('font-semibold text-foreground', item.tone)}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
