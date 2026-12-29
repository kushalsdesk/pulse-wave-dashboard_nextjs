'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { AlertTriangleIcon, CheckCircle2Icon, ClockIcon, GlobeIcon, PauseIcon, PlayIcon } from 'lucide-react'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PreviewShell, type PreviewBullet } from './preview-shell'

type RangeKey = '6h' | '12h' | '24h'
type MonitorFilterStatus = 'all' | 'CONFIRMED_DOWN' | 'SUSPECTED_DOWN' | 'OPERATIONAL' | 'PAUSED'

interface PreviewMonitor {
  id: string
  name: string
  url: string
  status: 'CONFIRMED_DOWN' | 'SUSPECTED_DOWN' | 'OPERATIONAL' | 'PAUSED'
  type: 'HTTP' | 'API' | 'PING'
  interval: string
  latency: string
  code: string
  uptime: string
}

const INITIAL_MONITORS: PreviewMonitor[] = [
  { id: 'checkout', name: 'Checkout Flow', url: 'https://shop.pulsewave.dev/checkout', status: 'CONFIRMED_DOWN', type: 'HTTP', interval: '60s', latency: '5.55s', code: '504', uptime: '98.89%' },
  { id: 'auth', name: 'Auth Service', url: 'https://auth.pulsewave.dev/v1/session', status: 'SUSPECTED_DOWN', type: 'API', interval: '15s', latency: '1.12s', code: '503', uptime: '99.18%' },
  { id: 'api', name: 'PulseWave API', url: 'https://api.pulsewave.dev/v2/health', status: 'OPERATIONAL', type: 'API', interval: '30s', latency: '128ms', code: '200', uptime: '99.82%' },
  { id: 'graphql', name: 'GraphQL Gateway', url: 'https://graph.pulsewave.dev/graphql', status: 'OPERATIONAL', type: 'API', interval: '30s', latency: '342ms', code: '200', uptime: '99.41%' },
  { id: 'billing', name: 'Billing Webhooks', url: 'https://billing.pulsewave.dev/hooks/stripe', status: 'OPERATIONAL', type: 'API', interval: '60s', latency: '176ms', code: '200', uptime: '99.72%' },
  { id: 'marketing', name: 'Marketing Site', url: 'https://pulsewave.dev', status: 'OPERATIONAL', type: 'HTTP', interval: '60s', latency: '212ms', code: '200', uptime: '100.0%' },
  { id: 'status', name: 'Status Page CDN', url: 'https://status.pulsewave.dev', status: 'OPERATIONAL', type: 'HTTP', interval: '300s', latency: '58ms', code: '200', uptime: '100.0%' },
  { id: 'docs', name: 'Docs Portal', url: 'https://docs.pulsewave.dev', status: 'OPERATIONAL', type: 'HTTP', interval: '300s', latency: '96ms', code: '200', uptime: '100.0%' },
  { id: 'edge', name: 'Edge Worker', url: 'https://edge.pulsewave.dev/ping', status: 'PAUSED', type: 'PING', interval: '300s', latency: '—', code: '—', uptime: '99.94%' },
]

const RANGE_DATA: Record<
  RangeKey,
  { labels: string[]; avg: number[]; p95: number[]; avgNow: string; peakP95: string; window: string }
> = {
  '24h': {
    labels: ['07:00', '09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00', '23:00', '01:00', '03:00', '05:00'],
    avg: [215, 205, 190, 210, 175, 200, 195, 295, 185, 215, 205, 285, 230, 195, 260, 240, 175, 190, 215, 185, 275, 210, 409],
    p95: [420, 390, 410, 440, 380, 425, 410, 1180, 430, 460, 450, 1540, 720, 460, 490, 450, 410, 445, 430, 395, 1380, 480, 560],
    avgNow: '409ms',
    peakP95: '1.54s',
    window: 'last 24h',
  },
  '12h': {
    labels: ['17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00', '00:00', '01:00', '02:00', '03:00', '05:00'],
    avg: [198, 220, 285, 210, 195, 240, 215, 180, 190, 215, 188, 275, 210, 409],
    p95: [440, 480, 1540, 620, 450, 490, 440, 410, 430, 420, 405, 1380, 490, 560],
    avgNow: '409ms',
    peakP95: '1.54s',
    window: 'last 12h',
  },
  '6h': {
    labels: ['23:00', '00:00', '01:00', '02:00', '03:00', '03:30', '04:00', '04:30', '05:00'],
    avg: [185, 190, 210, 188, 205, 275, 230, 260, 409],
    p95: [410, 435, 425, 405, 460, 1380, 520, 495, 560],
    avgNow: '409ms',
    peakP95: '1.38s',
    window: 'last 6h',
  },
}

const BULLETS: PreviewBullet[] = [
  { key: 'kpi', label: 'KPI cells for monitors, operational count, open outages and average response time' },
  { key: 'latency', label: 'Aggregate latency on a log scale in 30-minute buckets, with 6h / 12h / 24h range tabs' },
  { key: 'monitors', label: 'Searchable, filterable monitor table with status tags, latest latency and quick actions' },
]

const W = 820
const H = 178
const PAD_L = 54
const PAD_R = 14
const PAD_T = 14
const PAD_B = 26
const PLOT_W = W - PAD_L - PAD_R
const PLOT_H = H - PAD_T - PAD_B

function msToY(ms: number): number {
  const minL = Math.log10(40)
  const maxL = Math.log10(1800)
  const norm = (Math.log10(Math.max(40, Math.min(1800, ms))) - minL) / (maxL - minL)
  return Number((PAD_T + PLOT_H * (1 - norm)).toFixed(1))
}

function buildSmoothPath(pts: { x: number; y: number }[]): string {
  if (!pts.length) return ''
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i]
    const p1 = pts[i + 1]
    const cx = ((p0.x + p1.x) / 2).toFixed(1)
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`
  }
  return d
}

function fmtMs(ms: number) {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${Math.round(ms)}ms`
}

export function OverviewPreview({
  facts,
}: {
  facts: { monitors: number; checks: number; openIncidents: number }
}) {
  const areaGradId = useId()
  const scanGlowId = useId()
  const svgRef = useRef<SVGSVGElement>(null)
  const avgPathRef = useRef<SVGPathElement>(null)
  const scanDotRef = useRef<SVGCircleElement>(null)
  const scanHaloRef = useRef<SVGCircleElement>(null)

  const [range, setRange] = useState<RangeKey>('24h')
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const hoverIdxRef = useRef<number | null>(null)
  const [checksTracked, setChecksTracked] = useState(facts.checks)
  const [avgMs, setAvgMs] = useState(185)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<MonitorFilterStatus>('all')
  const [typeFilter, setTypeFilter] = useState<'all' | 'HTTP' | 'API' | 'PING'>('all')
  const [monitors, setMonitors] = useState<PreviewMonitor[]>(INITIAL_MONITORS)

  const chartData = RANGE_DATA[range]
  const avgPts = useMemo(
    () =>
      chartData.avg.map((ms, i) => ({
        x: Number((PAD_L + (i / (chartData.avg.length - 1)) * PLOT_W).toFixed(1)),
        y: msToY(ms),
        ms,
      })),
    [chartData],
  )
  const p95Pts = useMemo(
    () =>
      chartData.p95.map((ms, i) => ({
        x: Number((PAD_L + (i / (chartData.p95.length - 1)) * PLOT_W).toFixed(1)),
        y: msToY(ms),
        ms,
      })),
    [chartData],
  )

  const avgD = useMemo(() => buildSmoothPath(avgPts), [avgPts])
  const p95D = useMemo(() => buildSmoothPath(p95Pts), [p95Pts])
  const areaD = `${avgD} L ${(PAD_L + PLOT_W).toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} L ${PAD_L} ${(PAD_T + PLOT_H).toFixed(1)} Z`

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return
    const id = setInterval(() => {
      setChecksTracked((c) => c + Math.floor(Math.random() * 2) + 1)
      setAvgMs(178 + Math.floor(Math.random() * 14))
    }, 3000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    hoverIdxRef.current = hoverIdx
  }, [hoverIdx])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return
    const pathEl = avgPathRef.current
    if (!pathEl) return

    const totalLen = pathEl.getTotalLength()
    // Smooth 60fps stroke draw-in whenever the range changes
    pathEl.style.transition = 'none'
    pathEl.style.strokeDasharray = String(totalLen)
    pathEl.style.strokeDashoffset = String(totalLen)
    const drawRaf = requestAnimationFrame(() => {
      pathEl.style.transition = 'stroke-dashoffset 0.75s cubic-bezier(0.22, 1, 0.36, 1)'
      pathEl.style.strokeDashoffset = '0'
    })

    // Smooth 60fps scan pulse gliding along the curve (zero React re-renders)
    let progress = 0
    let last = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      progress = (progress + dt * 0.16) % 1
      const pt = pathEl.getPointAtLength(progress * totalLen)
      const hidden = hoverIdxRef.current !== null
      const dot = scanDotRef.current
      const halo = scanHaloRef.current
      if (dot && halo) {
        dot.setAttribute('cx', pt.x.toFixed(2))
        dot.setAttribute('cy', pt.y.toFixed(2))
        halo.setAttribute('cx', pt.x.toFixed(2))
        halo.setAttribute('cy', pt.y.toFixed(2))
        const edgeFade = Math.min(1, progress * 10, (1 - progress) * 10)
        dot.setAttribute('opacity', hidden ? '0' : (0.95 * edgeFade).toFixed(3))
        halo.setAttribute('opacity', hidden ? '0' : (0.45 * edgeFade).toFixed(3))
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(drawRaf)
      cancelAnimationFrame(rafId)
    }
  }, [avgD])

  const filteredMonitors = useMemo(
    () =>
      monitors.filter((m) => {
        const matchesQ =
          !query.trim() ||
          m.name.toLowerCase().includes(query.toLowerCase()) ||
          m.url.toLowerCase().includes(query.toLowerCase())
        const matchesS = statusFilter === 'all' || m.status === statusFilter
        const matchesT = typeFilter === 'all' || m.type === typeFilter
        return matchesQ && matchesS && matchesT
      }),
    [monitors, query, statusFilter, typeFilter],
  )

  const activePt = hoverIdx !== null ? avgPts[hoverIdx] : null
  const activeP95 = hoverIdx !== null ? p95Pts[hoverIdx] : null
  const activeLabel =
    hoverIdx !== null
      ? chartData.labels[
          Math.min(
            chartData.labels.length - 1,
            Math.round((hoverIdx / (avgPts.length - 1)) * (chartData.labels.length - 1)),
          )
        ]
      : ''

  const handleChartMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const relX = ((e.clientX - rect.left) / rect.width) * W
    let nearest = 0
    let minD = Infinity
    avgPts.forEach((pt, i) => {
      const d = Math.abs(pt.x - relX)
      if (d < minD) {
        minD = d
        nearest = i
      }
    })
    setHoverIdx(nearest)
  }

  return (
    <PreviewShell
      index="01"
      title="Overview"
      description="The whole fleet on one ruled page: four hairline KPI cells sit above the aggregate latency panel and the monitor explorer."
      url="pulsewave.dev/console"
      caption="Capture 01 · Overview · 1440px viewport"
      activeNav="Overview"
      openIncidentsCount={2}
      crumb="PULSEWAVE / OVERVIEW"
      pageTitle="Overview"
      bullets={BULLETS}
      searchValue={query}
      onSearchChange={setQuery}
      topbarExtra={
        <div className="flex flex-wrap items-center gap-4 border-b border-[#1c1c22] bg-[#0a0a0e] px-4 py-2 font-mono text-[11px] font-medium tracking-[0.04em] text-[#9ca3af]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#ffe082]">
            <span className="pw-cp-dot gold" aria-hidden="true" />
            TELEMETRY
          </span>
          <span>
            ENV <strong className="font-semibold text-[#e4e4e7]">production</strong>
          </span>
          <span>
            CHECKS TRACKED{' '}
            <strong className="tabular font-semibold text-[#e4e4e7]">{formatNumber(checksTracked)}</strong>
          </span>
          <span>
            ALERT ROUTES <strong className="font-semibold text-[#e4e4e7]">11</strong>
          </span>
          <span>
            OPEN INCIDENTS <strong className="font-semibold text-[#fca5a5]">{facts.openIncidents}</strong>
          </span>
          <span className="hidden xl:inline">
            DATA SOURCE <strong className="font-semibold text-[#e4e4e7]">in-memory seed</strong>
          </span>
        </div>
      }
    >
      {({ spotlight, showToast }) => (
        <div className="flex h-full min-h-0 flex-col gap-4 overflow-hidden">
          {/* ZONE 1: 4 Hairline KPI Cells */}
          <div className={cn('pw-cp-zone shrink-0', spotlight === 'kpi' && 'is-spotlit')}>
            <div className="grid grid-cols-4 gap-px overflow-hidden rounded-[8px] border border-[#1c1c22] bg-[#1c1c22]">
              <div className="bg-[#0b0b0e] p-3.5">
                <div className="flex items-center justify-between font-mono text-[11px] font-semibold tracking-[0.04em] text-[#9ca3af]">
                  <span>TOTAL MONITORS</span>
                  <GlobeIcon className="size-[14px] text-[#a1a1aa]" aria-hidden="true" />
                </div>
                <div className="mt-2 font-display text-[26px] leading-none font-semibold text-white">9</div>
                <div className="mt-1.5 text-[11.5px] text-[#9ca3af]">1 paused · 8 actively probing</div>
              </div>

              <div className="bg-[#0b0b0e] p-3.5">
                <div className="flex items-center justify-between font-mono text-[11px] font-semibold tracking-[0.04em] text-[#9ca3af]">
                  <span>OPERATIONAL</span>
                  <CheckCircle2Icon className="size-[14px] text-[#34d399]" aria-hidden="true" />
                </div>
                <div className="mt-2 font-display text-[26px] leading-none font-semibold text-white">
                  6<span className="ml-1 font-mono text-[12px] font-medium text-[#9ca3af]">of 9</span>
                </div>
                <div className="mt-1.5 text-[11.5px] text-[#9ca3af]">67% answering with a 2xx response</div>
              </div>

              <div className="pw-cp-outage-glow p-3.5">
                <div className="flex items-center justify-between font-mono text-[11px] font-semibold tracking-[0.04em] text-[#9ca3af]">
                  <span>ACTIVE OUTAGES</span>
                  <AlertTriangleIcon className="size-[14px] text-[#f87171]" aria-hidden="true" />
                </div>
                <div className="mt-2 font-display text-[26px] leading-none font-semibold text-[#f87171]">2</div>
                <div className="mt-1.5 text-[11.5px] text-[#9ca3af]">Suspected and confirmed need triage</div>
              </div>

              <div className="bg-[#0b0b0e] p-3.5">
                <div className="flex items-center justify-between font-mono text-[11px] font-semibold tracking-[0.04em] text-[#9ca3af]">
                  <span>AVG RESPONSE TIME</span>
                  <ClockIcon className="size-[14px] text-[#a1a1aa]" aria-hidden="true" />
                </div>
                <div className="tabular mt-2 font-display text-[26px] leading-none font-semibold text-white">
                  {avgMs}
                  <span className="ml-0.5 font-mono text-[12px] font-medium text-[#9ca3af]">ms</span>
                </div>
                <div className="mt-1.5 text-[11.5px] text-[#9ca3af]">Latest probe across healthy monitors</div>
              </div>
            </div>
          </div>

          {/* ZONE 2: Aggregate Latency Panel */}
          <div className={cn('pw-cp-zone shrink-0', spotlight === 'latency' && 'is-spotlit')}>
            <div className="overflow-hidden rounded-[8px] border border-[#1c1c22] bg-[#0b0b0e]">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1c1c22] px-4 py-3.5">
                <div>
                  <div className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#f5b82e]">
                    AGGREGATE LATENCY
                  </div>
                  <h4 className="mt-0.5 text-[15px] font-semibold text-white">
                    Response time across the fleet
                  </h4>
                  <p className="mt-0.5 text-[12px] text-[#9ca3af]">
                    Average and p95 response time in 30-minute buckets. Hover any point for the exact window.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-3 font-mono text-[11px] font-medium text-[#9ca3af]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-[2px] w-3 bg-[#f5b82e]" />
                      AVERAGE
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-0 w-3 border-t border-dashed border-[#a1a1aa]" />
                      P95
                    </span>
                  </div>
                  <div className="inline-flex rounded-[6px] border border-[#272730] bg-[#0f0f14] p-0.5">
                    {(['6h', '12h', '24h'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setRange(r)
                          setHoverIdx(null)
                        }}
                        className={cn(
                          'cursor-pointer rounded-[4px] px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase transition-colors',
                          range === r
                            ? 'bg-[#f5b82e]/[0.18] text-[#ffe082]'
                            : 'text-[#9ca3af] hover:text-white',
                        )}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* SVG Chart */}
              <div
                onMouseMove={handleChartMove}
                onMouseLeave={() => setHoverIdx(null)}
                className="relative px-3 pt-2"
              >
                <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="h-[158px] w-full">
                  <defs>
                    <linearGradient id={areaGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#f5b82e" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#f5b82e" stopOpacity="0" />
                    </linearGradient>
                    <filter id={scanGlowId} x="-80%" y="-80%" width="260%" height="260%">
                      <feGaussianBlur stdDeviation="2.8" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {[
                    { ms: 1000, label: '1.00s' },
                    { ms: 500, label: '500ms' },
                    { ms: 250, label: '250ms' },
                    { ms: 100, label: '100ms' },
                    { ms: 50, label: '50ms' },
                  ].map((tick) => {
                    const y = msToY(tick.ms)
                    return (
                      <g key={tick.ms}>
                        <line
                          x1={PAD_L}
                          x2={W - PAD_R}
                          y1={y}
                          y2={y}
                          stroke="rgba(255,255,255,0.05)"
                          strokeDasharray="2 4"
                        />
                        <text
                          x={PAD_L - 8}
                          y={y + 3.5}
                          textAnchor="end"
                          fill="#8b8b95"
                          fontFamily="var(--font-mono)"
                          fontSize="10.5"
                          fontWeight="500"
                        >
                          {tick.label}
                        </text>
                      </g>
                    )
                  })}

                  {chartData.labels.map((lbl, i) => {
                    const x = Number((PAD_L + (i / (chartData.labels.length - 1)) * PLOT_W).toFixed(1))
                    return (
                      <text
                        key={lbl}
                        x={x}
                        y={H - 6}
                        textAnchor="middle"
                        fill="#8b8b95"
                        fontFamily="var(--font-mono)"
                        fontSize="10.5"
                        fontWeight="500"
                      >
                        {lbl}
                      </text>
                    )
                  })}

                  <path d={areaD} fill={`url(#${areaGradId})`} />
                  <path
                    d={p95D}
                    fill="none"
                    stroke="rgba(161,161,170,0.55)"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                  <path
                    ref={avgPathRef}
                    d={avgD}
                    fill="none"
                    stroke="#f5b82e"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  <circle
                    ref={scanHaloRef}
                    cx={avgPts[0]?.x ?? PAD_L}
                    cy={avgPts[0]?.y ?? PAD_T}
                    r="6.5"
                    fill="none"
                    stroke="#ffe082"
                    strokeWidth="1.2"
                    opacity="0"
                  />
                  <circle
                    ref={scanDotRef}
                    cx={avgPts[0]?.x ?? PAD_L}
                    cy={avgPts[0]?.y ?? PAD_T}
                    r="3.2"
                    fill="#ffe082"
                    filter={`url(#${scanGlowId})`}
                    opacity="0"
                  />

                  {activePt && activeP95 && (
                    <>
                      <line
                        x1={activePt.x}
                        x2={activePt.x}
                        y1={PAD_T}
                        y2={PAD_T + PLOT_H}
                        stroke="rgba(245,184,46,0.35)"
                        strokeDasharray="2 2"
                      />
                      <circle cx={activeP95.x} cy={activeP95.y} r="3.2" fill="#d4d4d8" stroke="#070709" strokeWidth="1.5" />
                      <circle cx={activePt.x} cy={activePt.y} r="4" fill="#ffe082" stroke="#070709" strokeWidth="1.5" />
                    </>
                  )}
                </svg>

                {activePt && activeP95 && (
                  <div
                    className="pw-cp-tooltip"
                    style={{
                      left: activePt.x > W * 0.68 ? `calc(${(activePt.x / W) * 100}% - 180px)` : `calc(${(activePt.x / W) * 100}% + 14px)`,
                    }}
                  >
                    <div className="mb-1.5 flex items-center justify-between text-[#a1a1aa]">
                      <span>{activeLabel} UTC</span>
                      <span className={activeP95.ms >= 1000 ? 'text-[#f87171]' : 'text-[#34d399]'}>
                        {activeP95.ms >= 1000 ? '91.2% 2xx' : '99.8% 2xx'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#71717a]">
                      <span>AVERAGE</span>
                      <strong className="text-[#ffe082]">{fmtMs(activePt.ms)}</strong>
                    </div>
                    <div className="flex items-center justify-between text-[#71717a]">
                      <span>P95</span>
                      <strong className="text-white">{fmtMs(activeP95.ms)}</strong>
                    </div>
                    {activeP95.ms >= 1000 && (
                      <div className="mt-1.5 border-t border-white/[0.06] pt-1 text-[11px] font-medium text-[#fca5a5]">
                        504 upstream gateway spike
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 3-Column Footer Stats */}
              <div className="grid grid-cols-3 gap-px border-t border-[#1c1c22] bg-[#1c1c22] font-mono">
                <div className="bg-[#0b0b0e] px-4 py-2.5">
                  <div className="text-[11px] font-semibold tracking-[0.05em] text-[#8b8b95]">AVG NOW</div>
                  <div className="mt-0.5 text-[14px] font-semibold text-white">{chartData.avgNow}</div>
                </div>
                <div className="bg-[#0b0b0e] px-4 py-2.5">
                  <div className="text-[11px] font-semibold tracking-[0.05em] text-[#8b8b95]">PEAK P95</div>
                  <div className="mt-0.5 text-[14px] font-semibold text-[#ffe082]">{chartData.peakP95}</div>
                </div>
                <div className="bg-[#0b0b0e] px-4 py-2.5">
                  <div className="text-[11px] font-semibold tracking-[0.05em] text-[#8b8b95]">WINDOW</div>
                  <div className="mt-0.5 text-[14px] font-semibold text-white">{chartData.window}</div>
                </div>
              </div>
            </div>
          </div>

          {/* ZONE 3: Monitors Table (only the rows scroll; KPIs and chart stay pinned) */}
          <div className={cn('pw-cp-zone flex min-h-0 flex-1 flex-col', spotlight === 'monitors' && 'is-spotlit')}>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[8px] border border-[#1c1c22] bg-[#0b0b0e]">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#1c1c22] px-4 py-3">
                <div>
                  <h4 className="text-[14.5px] font-semibold text-white">Monitors</h4>
                  <p className="text-[12px] text-[#9ca3af]">
                    Search the fleet, filter by status or probe type, and act without leaving the page.
                  </p>
                </div>
                <span className="font-mono text-[11px] font-semibold tracking-[0.05em] text-[#9ca3af]">
                  {filteredMonitors.length} OF {monitors.length}
                </span>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-[#1c1c22] px-4 py-2.5">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by name or URL..."
                  aria-label="Filter monitors by name or URL"
                  className="min-w-[180px] flex-1 rounded-[6px] border border-[#272730] bg-[#0f0f14] px-2.5 py-1.5 text-[12px] text-[#f4f4f5] placeholder-[#71717a] outline-none focus:border-[#f5b82e]/50"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as MonitorFilterStatus)}
                  aria-label="Filter by status"
                  className="rounded-[6px] border border-[#272730] bg-[#0f0f14] px-2.5 py-1.5 text-[12px] text-[#e4e4e7] outline-none focus:border-[#f5b82e]/50"
                >
                  <option value="all">All statuses</option>
                  <option value="CONFIRMED_DOWN">Confirmed Down</option>
                  <option value="SUSPECTED_DOWN">Suspected Down</option>
                  <option value="OPERATIONAL">Operational</option>
                  <option value="PAUSED">Paused</option>
                </select>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as 'all' | 'HTTP' | 'API' | 'PING')}
                  aria-label="Filter by probe type"
                  className="rounded-[6px] border border-[#272730] bg-[#0f0f14] px-2.5 py-1.5 text-[12px] text-[#e4e4e7] outline-none focus:border-[#f5b82e]/50"
                >
                  <option value="all">All types</option>
                  <option value="HTTP">HTTP</option>
                  <option value="API">API</option>
                  <option value="PING">PING</option>
                </select>
              </div>

              <div className="pw-cp-scroll min-h-0 flex-1 overflow-auto">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead className="sticky top-0 z-10 bg-[#0b0b0e]">
                    <tr className="border-b border-[#1c1c22] font-mono text-[11px] font-semibold tracking-[0.04em] text-[#8b8b95]">
                      <th className="px-4 py-2.5 font-semibold">MONITOR</th>
                      <th className="px-3 py-2.5 font-semibold">STATUS</th>
                      <th className="px-3 py-2.5 font-semibold">TYPE</th>
                      <th className="px-3 py-2.5 font-semibold">INTERVAL</th>
                      <th className="px-3 py-2.5 font-semibold">LATEST</th>
                      <th className="px-3 py-2.5 font-semibold">CODE</th>
                      <th className="px-3 py-2.5 font-semibold">UPTIME</th>
                      <th className="px-4 py-2.5 text-right font-semibold">ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMonitors.map((m) => {
                      const badge =
                        m.status === 'CONFIRMED_DOWN'
                          ? 'border-[#f87171]/35 bg-[#f87171]/12 text-[#fca5a5]'
                          : m.status === 'SUSPECTED_DOWN'
                            ? 'border-[#f5b82e]/40 bg-[#f5b82e]/12 text-[#ffe082]'
                            : m.status === 'PAUSED'
                              ? 'border-[#33333e] bg-white/[0.04] text-[#a1a1aa]'
                              : 'border-[#34d399]/30 bg-[#34d399]/12 text-[#6ee7b7]'
                      const dot =
                        m.status === 'CONFIRMED_DOWN'
                          ? 'crimson'
                          : m.status === 'SUSPECTED_DOWN'
                            ? 'gold'
                            : m.status === 'OPERATIONAL'
                              ? 'emerald'
                              : ''
                      return (
                        <tr
                          key={m.id}
                          className="border-b border-[#1c1c22]/80 last:border-b-0 hover:bg-[#13131a]"
                        >
                          <td className="px-4 py-2.5">
                            <div className="font-semibold text-[#f4f4f5]">{m.name}</div>
                            <div className="max-w-[200px] truncate font-mono text-[11px] text-[#8b8b95]">
                              {m.url}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={cn(
                                'inline-flex items-center gap-1.5 rounded-[4px] border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.02em] whitespace-nowrap',
                                badge,
                              )}
                            >
                              {dot && <span className={cn('pw-cp-dot', dot)} aria-hidden="true" />}
                              {m.status === 'OPERATIONAL' ? 'UP' : m.status}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px] font-medium text-[#b4b4bd]">{m.type}</td>
                          <td className="px-3 py-2.5 font-mono text-[11.5px] text-[#9ca3af]">{m.interval}</td>
                          <td className="tabular px-3 py-2.5 font-mono text-[11.5px] font-medium text-[#e4e4e7]">
                            {m.latency}
                          </td>
                          <td
                            className={cn(
                              'tabular px-3 py-2.5 font-mono text-[11.5px] font-semibold',
                              m.code.startsWith('5') ? 'text-[#fca5a5]' : 'text-[#b4b4bd]',
                            )}
                          >
                            {m.code}
                          </td>
                          <td className="tabular px-3 py-2.5 font-mono text-[11.5px] font-medium text-[#e4e4e7]">
                            {m.uptime}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setMonitors((prev) =>
                                  prev.map((row) =>
                                    row.id === m.id
                                      ? {
                                          ...row,
                                          status: row.status === 'PAUSED' ? 'OPERATIONAL' : 'PAUSED',
                                        }
                                      : row,
                                  ),
                                )
                                showToast(
                                  m.status === 'PAUSED'
                                    ? `Resumed ${m.name}`
                                    : `Paused ${m.name}`,
                                )
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-[5px] border border-[#2d2d38] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] font-medium text-[#d4d4d8] transition-colors hover:border-[#f5b82e]/45 hover:text-white"
                            >
                              {m.status === 'PAUSED' ? (
                                <>
                                  <PlayIcon className="size-2.5" aria-hidden="true" />
                                  Resume
                                </>
                              ) : (
                                <>
                                  <PauseIcon className="size-2.5" aria-hidden="true" />
                                  Pause
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                    {filteredMonitors.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center font-mono text-[11px] text-[#71717a]">
                          No monitors match those filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </PreviewShell>
  )
}
