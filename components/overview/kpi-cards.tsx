import { CheckCircle2Icon, GaugeIcon, RadarIcon, TriangleAlertIcon, type LucideIcon } from 'lucide-react'
import type { OverviewKpis } from '@/lib/store'
import { cn } from '@/lib/utils'

interface KpiCellProps {
  label: string
  value: string
  unit?: string
  hint: string
  icon: LucideIcon
  iconClassName?: string
  valueClassName?: string
  cellClassName?: string
}

function KpiCell({
  label,
  value,
  unit,
  hint,
  icon: Icon,
  iconClassName,
  valueClassName,
  cellClassName,
}: KpiCellProps) {
  return (
    <article className={cn('bg-background p-5 sm:p-6', cellClassName)}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-mono text-[11px] leading-4 font-semibold tracking-[0.06em] text-ink-muted uppercase">
          {label}
        </h3>
        <Icon className={cn('size-4 shrink-0 text-ink-muted', iconClassName)} aria-hidden="true" />
      </div>
      <p className="mt-5 flex items-baseline gap-1.5">
        <span
          className={cn(
            'font-display text-[38px] leading-none font-semibold tracking-[-0.03em] tabular-nums',
            valueClassName,
          )}
        >
          {value}
        </span>
        {unit && <span className="font-mono text-sm font-medium text-ink-muted">{unit}</span>}
      </p>
      <p className="mt-2.5 text-[13.5px] leading-5 text-ink-muted">{hint}</p>
    </article>
  )
}

export function KpiCards({ kpis }: { kpis: OverviewKpis }) {
  const healthyPct = kpis.total > 0 ? Math.round((kpis.up / kpis.total) * 100) : 0
  const avg = kpis.avgResponseMs
  const avgValue = avg === null ? '—' : avg >= 1000 ? (avg / 1000).toFixed(2) : String(avg)
  const avgUnit = avg === null ? undefined : avg >= 1000 ? 's' : 'ms'

  return (
    <section
      aria-label="Fleet summary"
      className="grid grid-cols-1 gap-px overflow-hidden rounded-[10px] border border-border bg-border sm:grid-cols-2 xl:grid-cols-4"
    >
      <KpiCell
        label="Total monitors"
        value={String(kpis.total)}
        hint={
          kpis.paused > 0
            ? `${kpis.paused} paused · ${kpis.total - kpis.paused} actively probing`
            : 'Every endpoint is actively probing'
        }
        icon={RadarIcon}
      />
      <KpiCell
        label="Operational"
        value={String(kpis.up)}
        unit={`of ${kpis.total}`}
        hint={`${healthyPct}% of the fleet answering with a 2xx response`}
        icon={CheckCircle2Icon}
        iconClassName="text-success"
      />
      <KpiCell
        label="Active outages"
        value={String(kpis.activeOutages)}
        hint={
          kpis.activeOutages > 0 ? 'Suspected and confirmed incidents need triage' : 'No suspected or confirmed outages'
        }
        icon={TriangleAlertIcon}
        iconClassName={kpis.activeOutages > 0 ? 'text-danger' : 'text-ink-muted'}
        valueClassName={kpis.activeOutages > 0 ? 'text-danger' : undefined}
        cellClassName={kpis.activeOutages > 0 ? 'pw-dash-outage-glow' : undefined}
      />
      <KpiCell
        label="Avg response time"
        value={avgValue}
        unit={avgUnit}
        hint="Latest probe averaged across healthy monitors"
        icon={GaugeIcon}
      />
    </section>
  )
}
