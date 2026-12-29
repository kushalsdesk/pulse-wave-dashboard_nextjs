'use client'

import { useId } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { AggregatePoint } from '@/lib/mock-data'
import { formatMs, formatTime } from '@/lib/format'

interface TooltipItem {
  payload?: AggregatePoint
}

function AggregateTooltip({ active, payload }: { active?: boolean; payload?: TooltipItem[] }) {
  if (!active || !payload?.length) return null
  const point = payload[0]?.payload
  if (!point) return null
  return (
    <div className="min-w-44 rounded-[8px] border border-border bg-popover px-3.5 py-3 text-xs shadow-[0_12px_32px_rgba(0,0,0,0.35)]">
      <p className="font-mono text-[11px] text-ink-subtle">{formatTime(point.t)} UTC</p>
      <div className="mt-2 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="size-1.5 rounded-full bg-chart-1" aria-hidden="true" />
            Average
          </span>
          <span className="font-mono font-medium text-foreground tabular-nums">{formatMs(point.avgMs)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="size-1.5 rounded-full bg-chart-2" aria-hidden="true" />
            p95
          </span>
          <span className="font-mono font-medium text-foreground tabular-nums">{formatMs(point.p95Ms)}</span>
        </div>
      </div>
    </div>
  )
}

export function AggregateLatencyChart({ data }: { data: AggregatePoint[] }) {
  const gradientId = `agg-avg-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  return (
    <div className="h-[272px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 26, bottom: 0, left: -12 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.3} />
              <stop offset="60%" stopColor="var(--chart-1)" stopOpacity={0.08} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 5" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            minTickGap={48}
            tick={{ fontSize: 11, fill: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
          />
          <YAxis
            width={60}
            scale="log"
            domain={[50, 'auto']}
            allowDataOverflow={false}
            ticks={[50, 100, 250, 500, 1000, 2500, 5000, 10000]}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatMs(value)}
            tick={{ fontSize: 11, fill: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
          />
          <Tooltip
            content={<AggregateTooltip />}
            cursor={{ stroke: 'var(--foreground)', strokeOpacity: 0.3, strokeWidth: 1 }}
          />
          <Area
            type="monotone"
            dataKey="p95Ms"
            name="p95"
            stroke="var(--chart-2)"
            strokeWidth={1.25}
            strokeDasharray="4 4"
            fill="transparent"
            dot={false}
            activeDot={{ r: 3, strokeWidth: 0, fill: 'var(--chart-2)' }}
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="avgMs"
            name="average"
            stroke="var(--chart-1)"
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--background)', fill: 'var(--chart-1)' }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
