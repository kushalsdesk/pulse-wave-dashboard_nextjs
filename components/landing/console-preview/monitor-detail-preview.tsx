'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  BellIcon,
  Edit3Icon,
  ExternalLinkIcon,
  MailIcon,
  PauseIcon,
  PlayIcon,
  WebhookIcon,
  ZapIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { PreviewShell, type PreviewBullet } from './preview-shell'

type DetailTab = 'checks' | 'incidents' | 'channels'

interface ProbeSample {
  time: string
  ms: number
  code: number | null
  isUp: boolean
  error: string | null
}

const INITIAL_SAMPLES: ProbeSample[] = [
  { time: '04:58', ms: 320, code: 200, isUp: true, error: null },
  { time: '05:00', ms: 348, code: 200, isUp: true, error: null },
  { time: '05:02', ms: 334, code: 200, isUp: true, error: null },
  { time: '05:04', ms: 362, code: 200, isUp: true, error: null },
  { time: '05:06', ms: 341, code: 200, isUp: true, error: null },
  { time: '05:08', ms: 410, code: 200, isUp: true, error: null },
  { time: '05:10', ms: 356, code: 200, isUp: true, error: null },
  { time: '05:11', ms: 5040, code: 504, isUp: false, error: 'HTTP check failed with status 504' },
  { time: '05:12', ms: 5180, code: 504, isUp: false, error: 'HTTP check failed with status 504' },
  { time: '05:14', ms: 5550, code: 504, isUp: false, error: 'HTTP check failed with status 504' },
  { time: '05:16', ms: 5410, code: 504, isUp: false, error: 'fetch failed: ETIMEDOUT' },
  { time: '05:18', ms: 5290, code: 504, isUp: false, error: 'HTTP check failed with status 504' },
  { time: '05:20', ms: 5620, code: 504, isUp: false, error: 'HTTP check failed with status 504' },
  { time: '05:22', ms: 5480, code: 504, isUp: false, error: 'HTTP check failed with status 504' },
]

const INCIDENTS = [
  {
    id: 'inc-live',
    status: 'CONFIRMED_DOWN' as const,
    failures: 14,
    cause: 'Upstream payment gateway returned 504 after the 5s timeout',
    started: 'Dec 27, 05:14 UTC',
    resolved: 'Ongoing',
    duration: '13m 32s',
  },
  {
    id: 'inc-prev',
    status: 'RESOLVED' as const,
    failures: 29,
    cause: 'TLS certificate renewal missed for shop.pulsewave.dev',
    started: 'Dec 26, 22:17 UTC',
    resolved: 'Dec 26, 22:46 UTC',
    duration: '29m',
  },
]

const INITIAL_CHANNELS = [
  { id: 'ch-1', type: 'WEBHOOK' as const, dest: 'https://hooks.slack.com/services/T0P4W/B0C1K/7ac3f2', isActive: true },
  { id: 'ch-2', type: 'WEBHOOK' as const, dest: 'https://ops.pulsewave.dev/hooks/pagerduty', isActive: true },
  { id: 'ch-3', type: 'EMAIL' as const, dest: 'payments@pulsewave.dev', isActive: true },
]

const BULLETS: PreviewBullet[] = [
  { key: 'header', label: 'Status, protocol and consecutive-failure tags with inline Run check, Edit and Pause controls' },
  { key: 'chart', label: 'Log-scale response chart whose hover tooltip carries the status code for every probe' },
  { key: 'tabs', label: 'Checks history, incident timeline and alert channels in a single tabbed panel' },
]

const W = 820
const H = 166
const PAD_L = 54
const PAD_R = 14
const PAD_T = 14
const PAD_B = 24
const PLOT_W = W - PAD_L - PAD_R
const PLOT_H = H - PAD_T - PAD_B

function msToY(ms: number) {
  const minL = Math.log10(150)
  const maxL = Math.log10(8000)
  const norm = (Math.log10(Math.max(150, Math.min(8000, ms))) - minL) / (maxL - minL)
  return Number((PAD_T + PLOT_H * (1 - norm)).toFixed(1))
}

function fmtMs(ms: number) {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`
}

/**
 * Capture 02 · Monitor detail — synthesized directly from Capture 01's shared PreviewShell
 * so all three console captures share one cohesive ruled obsidian + volumetric gold design.
 */
export function MonitorDetailPreview() {
  const areaGradId = useId()
  const scanGlowId = useId()
  const svgRef = useRef<SVGSVGElement>(null)
  const linePathRef = useRef<SVGPathElement>(null)
  const scanDotRef = useRef<SVGCircleElement>(null)
  const scanHaloRef = useRef<SVGCircleElement>(null)

  const [paused, setPaused] = useState(false)
  const [probing, setProbing] = useState(false)
  const [tab, setTab] = useState<DetailTab>('checks')
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const hoverIdxRef = useRef<number | null>(null)
  const [samples, setSamples] = useState<ProbeSample[]>(INITIAL_SAMPLES)
  const [channels, setChannels] = useState(INITIAL_CHANNELS)

  const pts = useMemo(
    () =>
      samples.map((s, i) => ({
        x: Number((PAD_L + (i / Math.max(1, samples.length - 1)) * PLOT_W).toFixed(1)),
        y: msToY(s.ms),
        sample: s,
      })),
    [samples],
  )

  const lineD = useMemo(() => {
    if (!pts.length) return ''
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i]
      const p1 = pts[i + 1]
      const cx = ((p0.x + p1.x) / 2).toFixed(1)
      d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`
    }
    return d
  }, [pts])

  const areaD = `${lineD} L ${(PAD_L + PLOT_W).toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} L ${PAD_L} ${(PAD_T + PLOT_H).toFixed(1)} Z`

  useEffect(() => {
    hoverIdxRef.current = hoverIdx
  }, [hoverIdx])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return
    const pathEl = linePathRef.current
    if (!pathEl) return

    const totalLen = pathEl.getTotalLength()
    let progress = 0
    let last = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      progress = (progress + dt * 0.17) % 1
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
    return () => cancelAnimationFrame(rafId)
  }, [lineD])

  const active = hoverIdx !== null ? pts[hoverIdx] : null

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const relX = ((e.clientX - rect.left) / rect.width) * W
    let nearest = 0
    let minD = Infinity
    pts.forEach((p, i) => {
      const d = Math.abs(p.x - relX)
      if (d < minD) {
        minD = d
        nearest = i
      }
    })
    setHoverIdx(nearest)
  }

  return (
    <PreviewShell
      index="02"
      title="Monitor detail"
      description="One endpoint, end to end. Identity and controls at the top, the response-time trend beneath, then three underline tabs for the raw evidence."
      url="pulsewave.dev/console/monitors/checkout-flow"
      caption="Capture 02 · Monitor detail · 1440px viewport"
      activeNav="Monitors"
      openIncidentsCount={2}
      crumb="PULSEWAVE / MONITORS / CHECKOUT-FLOW"
      pageTitle="Checkout Flow"
      bullets={BULLETS}
    >
      {({ spotlight, showToast }) => (
        <div className="flex h-full min-h-0 flex-col gap-4">
          {/* ZONE 1: Monitor Identity & Inline Controls */}
          <div className={cn('pw-cp-zone shrink-0', spotlight === 'header' && 'is-spotlit')}>
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-[#1c1c22] bg-[#0b0b0e] px-4 py-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-[16px] font-semibold tracking-[-0.015em] text-white">Checkout Flow</h4>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.02em]',
                      paused
                        ? 'border-[#33333e] bg-white/[0.04] text-[#b4b4bd]'
                        : 'border-[#f87171]/35 bg-[#f87171]/12 text-[#fca5a5]',
                    )}
                  >
                    {!paused && <span className="pw-cp-dot crimson" aria-hidden="true" />}
                    {paused ? 'PAUSED' : 'CONFIRMED_DOWN'}
                  </span>
                  <span className="rounded-[4px] border border-[#2d2d38] bg-[#0f0f14] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#d4d4d8]">
                    HTTP
                  </span>
                  <span className="rounded-[4px] border border-[#2d2d38] bg-[#0f0f14] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#a1a1aa]">
                    60s
                  </span>
                  <span className="rounded-[4px] border border-[#f5b82e]/35 bg-[#f5b82e]/12 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#ffe082]">
                    14 consecutive failures
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 font-mono text-[11.5px] text-[#9ca3af]">
                  <span>https://shop.pulsewave.dev/checkout</span>
                  <ExternalLinkIcon className="size-3.5 text-[#71717a]" aria-hidden="true" />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={probing || paused}
                  onClick={() => {
                    setProbing(true)
                    setTimeout(() => {
                      const nextMs = 5100 + Math.floor(Math.random() * 580)
                      setSamples((prev) => [
                        ...prev.slice(1),
                        {
                          time: '05:24',
                          ms: nextMs,
                          code: 504,
                          isUp: false,
                          error: 'HTTP check failed with status 504',
                        },
                      ])
                      setProbing(false)
                      showToast(`Probe completed · 504 ETIMEDOUT (${fmtMs(nextMs)})`)
                    }, 650)
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#f5b82e]/45 bg-[#f5b82e]/12 px-3 py-1.5 font-mono text-[11.5px] font-semibold text-[#ffe082] transition-colors hover:bg-[#f5b82e]/22 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ZapIcon className="size-3.5" aria-hidden="true" />
                  <span>{probing ? 'Probing...' : 'Run check'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Open /console/monitors/checkout-flow to edit configuration')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#2d2d38] bg-white/[0.03] px-3 py-1.5 font-mono text-[11.5px] font-medium text-[#d4d4d8] transition-colors hover:text-white"
                >
                  <Edit3Icon className="size-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !paused
                    setPaused(next)
                    showToast(next ? 'Paused Checkout Flow scheduler' : 'Resumed Checkout Flow scheduler')
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#2d2d38] bg-white/[0.03] px-3 py-1.5 font-mono text-[11.5px] font-medium text-[#d4d4d8] transition-colors hover:text-white"
                >
                  {paused ? (
                    <>
                      <PlayIcon className="size-3" aria-hidden="true" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <PauseIcon className="size-3" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* ZONE 2: Log-Scale Response Chart */}
          <div className={cn('pw-cp-zone shrink-0', spotlight === 'chart' && 'is-spotlit')}>
            <div className="overflow-hidden rounded-[8px] border border-[#1c1c22] bg-[#0b0b0e]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1c1c22] px-4 py-3">
                <div>
                  <div className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#f5b82e]">
                    RESPONSE TIME
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#9ca3af]">
                    {samples.length} recent probes on a log scale. Hover any point for its HTTP status code.
                  </p>
                </div>
                <span className="font-mono text-[11px] font-medium text-[#8b8b95]">
                  responseTimeMs · checkedAt
                </span>
              </div>

              <div
                onMouseMove={handleMove}
                onMouseLeave={() => setHoverIdx(null)}
                className="relative px-3 pt-2 pb-1"
              >
                <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="h-[166px] w-full">
                  <defs>
                    <linearGradient id={areaGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#f87171" stopOpacity="0.22" />
                      <stop offset="55%" stopColor="#f5b82e" stopOpacity="0.12" />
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
                    { ms: 5000, label: '5.00s' },
                    { ms: 2000, label: '2.00s' },
                    { ms: 1000, label: '1.00s' },
                    { ms: 500, label: '500ms' },
                    { ms: 250, label: '250ms' },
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

                  <path d={areaD} fill={`url(#${areaGradId})`} />
                  <path
                    ref={linePathRef}
                    d={lineD}
                    fill="none"
                    stroke="#f5b82e"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {pts.map((p, idx) => (
                    <circle
                      key={`${p.sample.time}-${idx}`}
                      cx={p.x}
                      cy={p.y}
                      r={hoverIdx === idx ? 4.4 : p.sample.isUp ? 2.4 : 3.2}
                      fill={p.sample.isUp ? '#34d399' : '#f87171'}
                      stroke="#070709"
                      strokeWidth="1.2"
                      opacity={hoverIdx === idx || !p.sample.isUp ? 1 : 0.72}
                    />
                  ))}

                  <circle
                    ref={scanHaloRef}
                    cx={pts[0]?.x ?? PAD_L}
                    cy={pts[0]?.y ?? PAD_T}
                    r="6.5"
                    fill="none"
                    stroke="#ffe082"
                    strokeWidth="1.2"
                    opacity="0"
                  />
                  <circle
                    ref={scanDotRef}
                    cx={pts[0]?.x ?? PAD_L}
                    cy={pts[0]?.y ?? PAD_T}
                    r="3.2"
                    fill="#ffe082"
                    filter={`url(#${scanGlowId})`}
                    opacity="0"
                  />

                  {active && (
                    <line
                      x1={active.x}
                      x2={active.x}
                      y1={PAD_T}
                      y2={PAD_T + PLOT_H}
                      stroke="rgba(245,184,46,0.38)"
                      strokeDasharray="2 2"
                    />
                  )}

                  {pts
                    .filter((_, i) => i % 2 === 0 || i === pts.length - 1)
                    .map((p) => (
                      <text
                        key={`x-${p.sample.time}`}
                        x={p.x}
                        y={H - 5}
                        textAnchor="middle"
                        fill="#8b8b95"
                        fontFamily="var(--font-mono)"
                        fontSize="10.5"
                        fontWeight="500"
                      >
                        {p.sample.time}
                      </text>
                    ))}
                </svg>

                {active && (
                  <div
                    className="pw-cp-tooltip"
                    style={{
                      left:
                        active.x > W * 0.68
                          ? `calc(${(active.x / W) * 100}% - 180px)`
                          : `calc(${(active.x / W) * 100}% + 14px)`,
                    }}
                  >
                    <div className="mb-1 flex items-center justify-between text-[#a1a1aa]">
                      <span>{active.sample.time} UTC</span>
                      <span className={active.sample.isUp ? 'text-[#34d399]' : 'text-[#f87171]'}>
                        {active.sample.code ?? 'ERR'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#71717a]">
                      <span>LATENCY</span>
                      <strong className={active.sample.isUp ? 'text-[#ffe082]' : 'text-[#f87171]'}>
                        {fmtMs(active.sample.ms)}
                      </strong>
                    </div>
                    {active.sample.error && (
                      <div className="mt-1 border-t border-white/[0.06] pt-1 text-[11px] font-medium text-[#fca5a5]">
                        {active.sample.error}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ZONE 3: Tabbed Raw Evidence */}
          <div className={cn('pw-cp-zone flex min-h-0 flex-1 flex-col', spotlight === 'tabs' && 'is-spotlit')}>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[8px] border border-[#1c1c22] bg-[#0b0b0e]">
              <div className="flex shrink-0 items-center gap-1 border-b border-[#1c1c22] px-3">
                {(
                  [
                    { id: 'checks', label: 'Checks history', count: samples.length },
                    { id: 'incidents', label: 'Incident timeline', count: INCIDENTS.length },
                    { id: 'channels', label: 'Alert channels', count: channels.length },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={cn(
                      'relative inline-flex cursor-pointer items-center gap-2 px-3 py-2.5 text-[12px] font-semibold transition-colors',
                      tab === item.id ? 'text-[#ffe082]' : 'text-[#9ca3af] hover:text-white',
                    )}
                  >
                    <span>{item.label}</span>
                    <span className="rounded-[4px] bg-white/[0.07] px-1.5 font-mono text-[11px] font-medium text-[#d4d4d8]">
                      {item.count}
                    </span>
                    {tab === item.id && (
                      <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-[2px] bg-[#f5b82e]" />
                    )}
                  </button>
                ))}
              </div>

              {tab === 'checks' && (
                <div className="pw-cp-scroll min-h-0 flex-1 overflow-auto">
                  <table className="w-full border-collapse text-left font-mono text-[11.5px]">
                    <thead className="sticky top-0 z-10 bg-[#0b0b0e]">
                      <tr className="border-b border-[#1c1c22] text-[11px] font-semibold tracking-[0.04em] text-[#8b8b95]">
                        <th className="px-4 py-2.5 font-semibold">CHECKED AT</th>
                        <th className="px-3 py-2.5 font-semibold">STATE</th>
                        <th className="px-3 py-2.5 font-semibold">CODE</th>
                        <th className="px-3 py-2.5 font-semibold">LATENCY</th>
                        <th className="px-4 py-2.5 font-semibold">ERROR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...samples]
                        .reverse()
                        .slice(0, 5)
                        .map((s, idx) => (
                          <tr key={`${s.time}-${idx}`} className="border-b border-[#1c1c22]/80 last:border-b-0">
                            <td className="px-4 py-2 text-[#b4b4bd]">Dec 27, {s.time} UTC</td>
                            <td className="px-3 py-2">
                              <span
                                className={cn(
                                  'rounded-[4px] border px-1.5 py-0.5 text-[10.5px] font-semibold',
                                  s.isUp
                                    ? 'border-[#34d399]/30 bg-[#34d399]/12 text-[#6ee7b7]'
                                    : 'border-[#f87171]/35 bg-[#f87171]/12 text-[#fca5a5]',
                                )}
                              >
                                {s.isUp ? 'UP' : 'DOWN'}
                              </span>
                            </td>
                            <td className={cn('px-3 py-2 font-semibold', s.isUp ? 'text-[#6ee7b7]' : 'text-[#fca5a5]')}>
                              {s.code ?? '—'}
                            </td>
                            <td className="tabular px-3 py-2 font-medium text-[#e4e4e7]">{fmtMs(s.ms)}</td>
                            <td className="px-4 py-2 text-[#9ca3af]">{s.error ?? '—'}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === 'incidents' && (
                <div className="pw-cp-scroll min-h-0 flex-1 divide-y divide-[#1c1c22] overflow-y-auto">
                  {INCIDENTS.map((inc) => (
                    <div key={inc.id} className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'rounded-[4px] border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold',
                              inc.status === 'CONFIRMED_DOWN'
                                ? 'border-[#f87171]/35 bg-[#f87171]/12 text-[#fca5a5]'
                                : 'border-[#34d399]/30 bg-[#34d399]/12 text-[#6ee7b7]',
                            )}
                          >
                            {inc.status}
                          </span>
                          <span className="font-mono text-[11px] font-medium text-[#9ca3af]">
                            {inc.failures} failures
                          </span>
                        </div>
                        <span className="tabular font-mono text-[11.5px] font-medium text-[#b4b4bd]">
                          {inc.duration}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[12.5px] text-[#e4e4e7]">{inc.cause}</p>
                      <div className="mt-1 flex gap-4 font-mono text-[11px] text-[#8b8b95]">
                        <span>STARTED {inc.started}</span>
                        <span>RESOLVED {inc.resolved}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'channels' && (
                <div className="pw-cp-scroll min-h-0 flex-1 divide-y divide-[#1c1c22] overflow-y-auto">
                  {channels.map((ch) => (
                    <div key={ch.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-[6px] border border-[#272730] bg-[#0f0f14] text-[#ffe082]">
                          {ch.type === 'WEBHOOK' ? (
                            <WebhookIcon className="size-3.5" aria-hidden="true" />
                          ) : (
                            <MailIcon className="size-3.5" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#b4b4bd]">
                            <span>{ch.type}</span>
                            <BellIcon className="size-3 text-[#71717a]" aria-hidden="true" />
                          </div>
                          <div className="max-w-[360px] truncate font-mono text-[11.5px] text-[#f4f4f5]">
                            {ch.dest}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={ch.isActive}
                        aria-label={`Toggle ${ch.dest}`}
                        onClick={() => {
                          setChannels((prev) =>
                            prev.map((row) =>
                              row.id === ch.id ? { ...row, isActive: !row.isActive } : row,
                            ),
                          )
                          showToast(`${ch.type} channel ${ch.isActive ? 'muted' : 'enabled'}`)
                        }}
                        className={cn(
                          'relative h-5 w-9 cursor-pointer rounded-full border transition-colors',
                          ch.isActive
                            ? 'border-[#34d399]/50 bg-[#34d399]/25'
                            : 'border-[#272730] bg-white/[0.04]',
                        )}
                      >
                        <span
                          className={cn(
                            'absolute top-0.5 size-3.5 rounded-full transition-all',
                            ch.isActive ? 'left-[18px] bg-[#34d399]' : 'left-0.5 bg-[#71717a]',
                          )}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </PreviewShell>
  )
}
