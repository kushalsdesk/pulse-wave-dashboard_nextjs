'use client'

import { useMemo, useState } from 'react'
import { AggregateLatencyChart } from '@/components/charts/aggregate-latency-chart'
import { formatMs } from '@/lib/format'
import type { AggregatePoint } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

const RANGES = [
  { key: '6h', label: '6h', points: 12 },
  { key: '12h', label: '12h', points: 24 },
  { key: '24h', label: '24h', points: 48 },
] as const

type RangeKey = (typeof RANGES)[number]['key']

export function LatencyOverviewCard({ series }: { series: AggregatePoint[] }) {
  const [range, setRange] = useState<RangeKey>('24h')
  const activeRange = RANGES.find((item) => item.key === range) ?? RANGES[2]

  const visible = useMemo(() => series.slice(-activeRange.points), [series, activeRange.points])
  const latest = visible[visible.length - 1]
  const peakP95 = useMemo(() => visible.reduce((max, point) => Math.max(max, point.p95Ms), 0), [visible])

  return (
    <section aria-labelledby="aggregate-latency-heading" className="panel-card">
      <div className="flex flex-col gap-5 px-5 pt-6 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <p className="eyebrow text-ink-subtle">Aggregate latency</p>
          <h2
            id="aggregate-latency-heading"
            className="mt-2 font-display text-[24px] leading-[28px] font-medium tracking-[-0.01em]"
          >
            Response time across the fleet
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-ink-muted">
            Average and p95 response time in 30-minute buckets. Hover any point for the exact window.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex items-center gap-4 font-mono text-[12px] leading-4 tracking-[0.3px] text-ink-subtle uppercase">
            <span className="flex items-center gap-2">
              <span className="h-px w-4 bg-chart-1" aria-hidden="true" />
              Average
            </span>
            <span className="flex items-center gap-2">
              <span className="h-0 w-4 border-t border-dashed border-chart-2" aria-hidden="true" />
              p95
            </span>
          </div>

          <div role="group" aria-label="Time range" className="flex items-center gap-4">
            {RANGES.map((item) => {
              const selected = range === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setRange(item.key)}
                  className={cn(
                    'relative h-8 px-0.5 font-mono text-[12px] tracking-[0.3px] uppercase transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                    selected ? 'text-foreground' : 'text-ink-subtle hover:text-ink-soft',
                  )}
                >
                  {item.label}
                  {selected && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-primary" />}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="px-2 pt-5 pb-2 sm:px-4">
        <AggregateLatencyChart data={visible} />
      </div>

      <dl className="grid grid-cols-3 gap-px border-t border-border bg-border">
        <div className="bg-background px-5 py-4 sm:px-6">
          <dt className="eyebrow text-ink-subtle">Avg now</dt>
          <dd className="mt-2 font-display text-[20px] leading-6 font-medium tabular-nums">
            {latest ? formatMs(latest.avgMs) : '—'}
          </dd>
        </div>
        <div className="bg-background px-5 py-4 sm:px-6">
          <dt className="eyebrow text-ink-subtle">Peak p95</dt>
          <dd className="mt-2 font-display text-[20px] leading-6 font-medium tabular-nums">
            {formatMs(peakP95)}
          </dd>
        </div>
        <div className="bg-background px-5 py-4 sm:px-6">
          <dt className="eyebrow text-ink-subtle">Window</dt>
          <dd className="mt-2 font-display text-[20px] leading-6 font-medium">last {activeRange.label}</dd>
        </div>
      </dl>
    </section>
  )
}
