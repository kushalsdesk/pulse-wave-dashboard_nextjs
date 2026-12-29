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
          <p className="font-mono text-[11px] leading-4 font-semibold tracking-[0.06em] text-primary uppercase">
            Aggregate latency
          </p>
          <h2
            id="aggregate-latency-heading"
            className="mt-1.5 font-display text-[22px] leading-[28px] font-semibold tracking-[-0.015em]"
          >
            Response time across the fleet
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-ink-muted">
            Average and p95 response time in 30-minute buckets. Hover any point for the exact window.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="flex items-center gap-4 font-mono text-[11px] leading-4 font-medium tracking-[0.05em] text-ink-muted uppercase">
            <span className="flex items-center gap-2">
              <span className="h-[2px] w-3.5 rounded-full bg-chart-1" aria-hidden="true" />
              Average
            </span>
            <span className="flex items-center gap-2">
              <span className="h-0 w-3.5 border-t border-dashed border-chart-2" aria-hidden="true" />
              p95
            </span>
          </div>

          <div
            role="group"
            aria-label="Time range"
            className="inline-flex rounded-[7px] border border-border bg-surface p-0.5"
          >
            {RANGES.map((item) => {
              const selected = range === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setRange(item.key)}
                  className={cn(
                    'cursor-pointer rounded-[5px] px-2.5 py-1 font-mono text-[11.5px] font-semibold tracking-[0.04em] uppercase transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                    selected
                      ? 'bg-primary/15 text-primary'
                      : 'text-ink-muted hover:text-foreground',
                  )}
                >
                  {item.label}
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
          <dt className="font-mono text-[11px] font-semibold tracking-[0.06em] text-ink-muted uppercase">
            Avg now
          </dt>
          <dd className="mt-1.5 font-display text-[20px] leading-6 font-semibold tabular-nums">
            {latest ? formatMs(latest.avgMs) : '—'}
          </dd>
        </div>
        <div className="bg-background px-5 py-4 sm:px-6">
          <dt className="font-mono text-[11px] font-semibold tracking-[0.06em] text-ink-muted uppercase">
            Peak p95
          </dt>
          <dd className="mt-1.5 font-display text-[20px] leading-6 font-semibold text-primary tabular-nums">
            {formatMs(peakP95)}
          </dd>
        </div>
        <div className="bg-background px-5 py-4 sm:px-6">
          <dt className="font-mono text-[11px] font-semibold tracking-[0.06em] text-ink-muted uppercase">
            Window
          </dt>
          <dd className="mt-1.5 font-display text-[20px] leading-6 font-semibold">last {activeRange.label}</dd>
        </div>
      </dl>
    </section>
  )
}
