import { CheckCircle2Icon, GaugeIcon, RadarIcon, TriangleAlertIcon, type LucideIcon } from 'lucide-react'
import type { OverviewKpis } from '@/lib/store'

interface KpiCellProps {
  label: string
  value: string
  unit?: string
  hint: string
  icon: LucideIcon
}

function KpiCell({ label, value, unit, hint, icon: Icon }: KpiCellProps) {
  return (
    <article className="bg-background p-6 sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <h3 className="eyebrow text-ink-subtle">{label}</h3>
        <Icon className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
      </div>
      <p className="mt-6 flex items-baseline gap-1.5">
        <span className="font-display text-[40px] leading-none font-medium tracking-[-0.03em] tabular-nums">
          {value}
        </span>
        {unit && <span className="text-sm text-ink-muted">{unit}</span>}
      </p>
      <p className="mt-3 text-sm leading-6 text-ink-muted">{hint}</p>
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
      className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2 xl:grid-cols-4"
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
      />
      <KpiCell
        label="Active outages"
        value={String(kpis.activeOutages)}
        hint={
          kpis.activeOutages > 0 ? 'Suspected and confirmed incidents need triage' : 'No suspected or confirmed outages'
        }
        icon={TriangleAlertIcon}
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
