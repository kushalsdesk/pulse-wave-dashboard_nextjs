'use client'

import { useId, useMemo } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { SeriesPoint } from '@/lib/mock-data'
import { formatDateTime, formatMs, formatTime } from '@/lib/format'

interface ChartPoint extends SeriesPoint {
  label: string
}

interface TooltipItem {
  payload?: ChartPoint
}

function MonitorTooltip({ active, payload }: { active?: boolean; payload?: TooltipItem[] }) {
  if (!active || !payload?.length) return null
  const point = payload[0]?.payload
  if (!point) return null
  return (
    <div className="min-w-48 rounded-[8px] border border-border bg-popover px-3.5 py-3 text-xs shadow-[0_12px_32px_rgba(0,0,0,0.35)]">
      <p className="font-mono text-[11px] text-ink-subtle">{formatDateTime(point.t)} UTC</p>
      <p className="mt-1.5 flex items-baseline gap-1.5">
        <span className="font-display text-[20px] leading-6 font-medium tracking-tight tabular-nums text-foreground">
          {formatMs(point.ms)}
        </span>
        <span className="text-[11px] text-ink-muted">response time</span>
      </p>
      <div className="mt-2 flex items-center justify-between gap-4 border-t border-border pt-2">
        <span
          className={
            point.isUp
              ? 'flex items-center gap-1.5 font-medium text-success'
              : 'flex items-center gap-1.5 font-medium text-danger'
          }
        >
          <span className={`size-1.5 rounded-full ${point.isUp ? 'bg-success' : 'bg-danger'}`} aria-hidden="true" />
          {point.isUp ? 'Up' : 'Failed'}
        </span>
        <span className="font-mono text-[11px] text-ink-muted">
          {point.statusCode === null ? 'no response' : `HTTP ${point.statusCode}`}
        </span>
      </div>
    </div>
  )
}

export function MonitorLatencyChart({ points }: { points: SeriesPoint[] }) {
  const gradientId = `monitor-latency-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const data = useMemo<ChartPoint[]>(
    () => points.map((point) => ({ ...point, label: formatTime(point.t) })),
    [points],
  )

  const peak = useMemo(() => Math.max(1, ...data.map((point) => point.ms)), [data])
  const yMax = Math.max(200, Math.ceil((peak * 1.2) / 100) * 100)
  const yFloor = Math.min(10, Math.max(1, Math.min(...data.map((point) => point.ms)) * 0.7))

  return (
    <div className="h-[280px] w-full">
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
            minTickGap={56}
            tick={{ fontSize: 11, fill: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
          />
          <YAxis
            width={60}
            scale="log"
            domain={[yFloor, yMax]}
            allowDataOverflow={false}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatMs(value)}
            tick={{ fontSize: 11, fill: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
          />
          <Tooltip
            content={<MonitorTooltip />}
            cursor={{ stroke: 'var(--foreground)', strokeOpacity: 0.3, strokeWidth: 1 }}
          />
          <Area
            type="monotone"
            dataKey="ms"
            name="response time"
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
