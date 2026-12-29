'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { RotateCwIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const SPINNERS = ['⠋', '⠙', '⠹', '⠸'] as const
const PROBE_CMD = 'pulsewave probe'

const LATENCY_ROWS = [
  {
    label: '09:00',
    baseHour: 9,
    vals: [110, 128, 142, 135, 195, 130, 118, 165, 140, 122, 210, 138, 125, 148, 132, 120],
  },
  {
    label: '15:00',
    baseHour: 15,
    vals: [130, 145, 160, 138, 175, 150, 290, 5550, 410, 190, 155, 142, 136, 152, 128, 134],
  },
  {
    label: '21:00',
    baseHour: 21,
    vals: [115, 122, 130, 118, 140, 230, 145, 128, 124, 185, 132, 120, 116, 125, 119, 112],
  },
] as const

interface BucketItem {
  timeStr: string
  statusText: string
  msText: string
  isSpike: boolean
  height: number
}

const BUCKETS: BucketItem[] = LATENCY_ROWS.flatMap((row) =>
  row.vals.map((ms, idx) => {
    const isSpike = ms >= 5000
    const totalMins = row.baseHour * 60 + idx * 30
    const hh = String(Math.floor(totalMins / 60) % 24).padStart(2, '0')
    const mm = String(totalMins % 60).padStart(2, '0')
    const height = Math.max(4, Math.min(22, Math.round((Math.log(ms / 60) / Math.log(100)) * 21)))
    return {
      timeStr: `${hh}:${mm}`,
      statusText: isSpike ? '504 ETIMEDOUT' : '200 OK',
      msText: isSpike ? '5.55s' : `${ms}ms`,
      isSpike,
      height,
    }
  }),
)

function StageBackdrop({ filterId, state }: { filterId: string; state?: 'alert' | 'resolved' }) {
  return (
    <>
      <div className="pw-stage-grad" aria-hidden="true" />
      <div className="pw-stage-rays" aria-hidden="true" />
      <div className="pw-stage-tint" aria-hidden="true" />
      <svg className="pw-stage-grain" preserveAspectRatio="none" aria-hidden="true">
        <filter id={filterId}>
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${filterId})`} />
      </svg>
      <span className="sr-only">{state ? `Visual state: ${state}` : ''}</span>
    </>
  )
}

function TerminalHeader({
  title,
  onReplay,
  replayLabel,
  extra,
}: {
  title: string
  onReplay: () => void
  replayLabel: string
  extra?: React.ReactNode
}) {
  return (
    <div className="pw-term-header">
      <div className="flex items-center gap-2.5">
        <span className="text-[11px] tracking-[0.02em] text-[#71717a]">{title}</span>
        {extra}
      </div>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onReplay}
          title={replayLabel}
          aria-label={replayLabel}
          className="pw-replay-btn"
        >
          <RotateCwIcon className="size-3" aria-hidden="true" />
        </button>
        <div className="flex gap-[5px]" aria-hidden="true">
          <span className="size-1.5 rounded-full bg-[#2e2e36]" />
          <span className="size-1.5 rounded-full bg-[#2e2e36]" />
          <span className="size-1.5 rounded-full bg-[#2e2e36]" />
        </div>
      </div>
    </div>
  )
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

type ProbePhase = 'idle' | 'spin-0' | 'spin-1' | 'spin-2' | 'spin-3' | 'done'

const CARD_CLASS =
  'flex flex-col bg-background lg:row-span-2 lg:grid lg:grid-rows-subgrid'
const COPY_CLASS = 'px-6 pt-9 pb-7 sm:px-9 sm:pt-10 lg:min-h-[172px]'
const STAGE_CLASS = 'pw-feature-stage h-full min-h-[296px]'

function ProbeRunCard() {
  const filterId = useId()
  const reduced = useReducedMotion()
  const [typedLen, setTypedLen] = useState(reduced ? PROBE_CMD.length : 0)
  const [rows, setRows] = useState<[ProbePhase, ProbePhase, ProbePhase]>(
    reduced ? ['done', 'done', 'done'] : ['idle', 'idle', 'idle'],
  )
  const [showSummary, setShowSummary] = useState(reduced)
  const [cycle, setCycle] = useState(0)

  const replay = useCallback(() => setCycle((c) => c + 1), [])

  useEffect(() => {
    if (reduced) {
      setTypedLen(PROBE_CMD.length)
      setRows(['done', 'done', 'done'])
      setShowSummary(true)
      return
    }

    const timers: ReturnType<typeof setTimeout>[] = []
    const at = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms))

    setTypedLen(0)
    setRows(['idle', 'idle', 'idle'])
    setShowSummary(false)

    for (let i = 0; i <= PROBE_CMD.length; i++) {
      at(() => setTypedLen(i), i * 42)
    }

    const scheduleProbe = (rowIdx: 0 | 1 | 2, startAt: number) => {
      for (let s = 0; s < 4; s++) {
        at(() => {
          setRows((prev) => {
            const next = [...prev] as [ProbePhase, ProbePhase, ProbePhase]
            next[rowIdx] = `spin-${s}` as ProbePhase
            return next
          })
        }, startAt + s * 95)
      }
      at(() => {
        setRows((prev) => {
          const next = [...prev] as [ProbePhase, ProbePhase, ProbePhase]
          next[rowIdx] = 'done'
          return next
        })
      }, startAt + 420)
    }

    scheduleProbe(0, 820)
    scheduleProbe(1, 1420)
    scheduleProbe(2, 2020)
    at(() => setShowSummary(true), 2720)
    at(() => setCycle((c) => c + 1), 6800)

    return () => timers.forEach(clearTimeout)
  }, [cycle, reduced])

  const isAlert = rows[2] === 'done'

  const renderRow = (
    phase: ProbePhase,
    host: string,
    doneRight: React.ReactNode,
    failed = false,
  ) => {
    const visible = phase !== 'idle'
    const isSpinning = phase.startsWith('spin-')
    const spinIdx = isSpinning ? Number(phase.slice(5)) : 0

    return (
      <div className={cn('pw-cli-line', visible && 'show')}>
        {isSpinning ? (
          <>
            <span>
              <span className="text-[#fbbf24]">{SPINNERS[spinIdx]}</span> {host}
            </span>
            <span className="text-[#71717a]">probing...</span>
          </>
        ) : (
          <>
            <span>
              <span className={failed ? 'text-[#f87171]' : 'text-[#34d399]'}>
                {failed ? '✗' : '✓'}
              </span>{' '}
              {host}
            </span>
            <span>{doneRight}</span>
          </>
        )}
      </div>
    )
  }

  return (
    <article className={CARD_CLASS}>
      <div className={COPY_CLASS}>
        <h3 className="font-display text-[21px] leading-[28px] font-semibold tracking-[-0.02em] text-foreground">
          Instant visibility
        </h3>
        <p className="mt-2.5 max-w-[500px] text-[14.5px] leading-[1.62] text-ink-muted">
          Every monitor reports its status, response time and last check at a glance. The overview folds uptime,
          latency and open incidents into one ruled page.
        </p>
      </div>
      <div className={cn(STAGE_CLASS, isAlert && 'state-alert')}>
        <StageBackdrop filterId={filterId} state={isAlert ? 'alert' : undefined} />
        <div className="pw-terminal">
          <TerminalHeader title="probe run" onReplay={replay} replayLabel="Replay probe run" />
          <div className="pw-term-body">
            <div>
              <div className="pw-cli-line show">
                <span className="text-[#fbbf24]">
                  $ <span className="text-[#f4f4f5]">{PROBE_CMD.slice(0, typedLen)}</span>
                  {!isAlert && <span className="pw-cursor" aria-hidden="true" />}
                </span>
              </div>
              {renderRow(
                rows[0],
                'pulsewave.dev',
                <>
                  <span className="text-[#34d399]">200</span> 41ms
                </>,
              )}
              {renderRow(
                rows[1],
                'api.pulsewave.dev/v2',
                <>
                  <span className="text-[#34d399]">200</span> 118ms
                </>,
              )}
              {renderRow(
                rows[2],
                'shop.pulsewave.dev',
                <>
                  <span className="text-[#f87171]">504</span> 5.55s{' '}
                  <span className="text-[#f87171]">ETIMEDOUT</span>
                </>,
                true,
              )}
            </div>
            <div
              className={cn(
                'pw-cli-line mt-2 border-t border-white/[0.06] pt-2',
                showSummary && 'show',
              )}
            >
              <span>
                <span className="pw-pulse-dot red mr-1.5" aria-hidden="true" />
                <span className="text-[#71717a]">3 consecutive failures ·</span>{' '}
                <span className="text-[#f87171]">CONFIRMED_DOWN</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

function ThresholdLogCard() {
  const filterId = useId()
  const reduced = useReducedMotion()
  const [step, setStep] = useState(reduced ? 4 : 0)
  const [cycle, setCycle] = useState(0)

  const replay = useCallback(() => setCycle((c) => c + 1), [])

  useEffect(() => {
    if (reduced) {
      setStep(4)
      return
    }
    const timers: ReturnType<typeof setTimeout>[] = []
    const at = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms))

    setStep(0)
    at(() => setStep(1), 550)
    at(() => setStep(2), 1400)
    at(() => setStep(3), 2250)
    at(() => setStep(4), 2850)
    at(() => setCycle((c) => c + 1), 7000)

    return () => timers.forEach(clearTimeout)
  }, [cycle, reduced])

  const isAlert = step >= 3
  const pipCount = Math.min(step, 3)

  return (
    <article className={CARD_CLASS}>
      <div className={COPY_CLASS}>
        <h3 className="font-display text-[21px] leading-[28px] font-semibold tracking-[-0.02em] text-foreground">
          Confirm before you page
        </h3>
        <p className="mt-2.5 max-w-[500px] text-[14.5px] leading-[1.62] text-ink-muted">
          One blip is not an outage. Failures stack against your threshold, promoting SUSPECTED to CONFIRMED and
          opening an incident with a root cause.
        </p>
      </div>
      <div className={cn(STAGE_CLASS, isAlert && 'state-alert')}>
        <StageBackdrop filterId={filterId} state={isAlert ? 'alert' : undefined} />
        <div className="pw-terminal">
          <TerminalHeader
            title="threshold log"
            onReplay={replay}
            replayLabel="Replay threshold log"
            extra={
              <div className="inline-flex items-center gap-1" aria-label="Threshold meter">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={cn('pw-pip', i < pipCount && (isAlert ? 'crit' : 'warn'))}
                  />
                ))}
              </div>
            }
          />
          <div className="pw-term-body">
            <div>
              <div className={cn('pw-cli-line', step >= 1 && 'show')}>
                <span>
                  <span className="text-[#71717a]">01:14</span> check failed{' '}
                  <span className="text-[#fbbf24]">504</span> (1/3)
                </span>
                <span className="pw-mini-pill suspected">SUSPECTED</span>
              </div>
              <div className={cn('pw-cli-line', step >= 2 && 'show')}>
                <span>
                  <span className="text-[#71717a]">01:15</span> check failed{' '}
                  <span className="text-[#fbbf24]">504</span> (2/3)
                </span>
                <span className="pw-mini-pill suspected">SUSPECTED</span>
              </div>
              <div className={cn('pw-cli-line', step >= 3 && 'show')}>
                <span>
                  <span className="text-[#71717a]">01:16</span> check failed{' '}
                  <span className="text-[#f87171]">504</span> (3/3)
                </span>
                <span className="pw-mini-pill confirmed">LOCKED</span>
              </div>
              <div className={cn('pw-cli-line mt-1', step >= 4 && 'show')}>
                <span>
                  <span className="text-[#71717a]">01:16</span> incident opened
                </span>
                <span className="pw-mini-pill confirmed">CONFIRMED_DOWN</span>
              </div>
              <div className={cn('pw-cli-line', step >= 4 && 'show')}>
                <span className="text-[#71717a]">       root cause: upstream gateway timed out</span>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 border-t border-white/[0.06] pt-2 text-[9.5px] text-[#52525b]">
              <span className={cn(step === 0 && 'font-semibold text-[#34d399]')}>OK</span>
              <span>→</span>
              <span className={cn(step === 1 && 'font-semibold text-[#fbbf24]')}>1/3 SUSPECTED</span>
              <span>→</span>
              <span className={cn(step === 2 && 'font-semibold text-[#fbbf24]')}>2/3 SUSPECTED</span>
              <span>→</span>
              <span className={cn(step >= 3 && 'font-semibold text-[#f87171]')}>3/3 CONFIRMED</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

function LatencyContextCard() {
  const filterId = useId()
  const reduced = useReducedMotion()
  const [activeIdx, setActiveIdx] = useState(0)
  const hoveringRef = useRef(false)

  useEffect(() => {
    if (reduced) return
    const id = setInterval(() => {
      if (hoveringRef.current) return
      setActiveIdx((prev) => (prev + 1) % BUCKETS.length)
    }, 240)
    return () => clearInterval(id)
  }, [reduced])

  const current = BUCKETS[activeIdx] ?? BUCKETS[0]

  return (
    <article className={CARD_CLASS}>
      <div className={COPY_CLASS}>
        <h3 className="font-display text-[21px] leading-[28px] font-semibold tracking-[-0.02em] text-foreground">
          Latency with context
        </h3>
        <p className="mt-2.5 max-w-[500px] text-[14.5px] leading-[1.62] text-ink-muted">
          Average and p95 response time on a log-scale axis, in 30-minute buckets across a rolling 24 hours — with
          the status code behind every point.
        </p>
      </div>
      <div className={STAGE_CLASS}>
        <StageBackdrop filterId={filterId} />
        <div className="pw-terminal">
          <TerminalHeader
            title="latency · 24h"
            onReplay={() => setActiveIdx(0)}
            replayLabel="Reset scanner"
          />
          <div className="pw-term-body">
            <div>
              <div className="mb-2.5 flex items-center gap-4 text-[11px] text-[#a1a1aa]">
                <span>
                  avg <strong className="font-semibold text-[#f4f4f5]">185ms</strong>
                </span>
                <span>
                  p95 <strong className="font-semibold text-[#f4f4f5]">5.13s</strong>
                </span>
                <span>
                  peak <strong className="font-semibold text-[#fbbf24]">5.55s</strong>
                </span>
              </div>
              <div className="flex flex-col gap-[9px]">
                {LATENCY_ROWS.map((row, rowIdx) => (
                  <div key={row.label} className="flex items-end gap-2.5">
                    <span className="w-[38px] pb-0.5 text-[10.5px] leading-none text-[#71717a]">
                      {row.label}
                    </span>
                    <div className="grid h-[22px] flex-1 grid-cols-16 items-end gap-1">
                      {row.vals.map((_, colIdx) => {
                        const globalIdx = rowIdx * 16 + colIdx
                        const bucket = BUCKETS[globalIdx]
                        return (
                          <button
                            key={globalIdx}
                            type="button"
                            aria-label={`Inspect bucket ${bucket.timeStr}: ${bucket.statusText} ${bucket.msText}`}
                            style={{ height: `${bucket.height}px` }}
                            onMouseEnter={() => {
                              hoveringRef.current = true
                              setActiveIdx(globalIdx)
                            }}
                            onMouseLeave={() => {
                              hoveringRef.current = false
                            }}
                            onFocus={() => {
                              hoveringRef.current = true
                              setActiveIdx(globalIdx)
                            }}
                            onBlur={() => {
                              hoveringRef.current = false
                            }}
                            className={cn(
                              'pw-lat-bar border-0 p-0',
                              bucket.isSpike && 'is-spike',
                              activeIdx === globalIdx && 'is-active',
                            )}
                          />
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2 text-[10.5px] text-[#a1a1aa]">
              <span>
                bucket <span className="text-[#f4f4f5]">{current.timeStr}</span> ·{' '}
                <span className={current.isSpike ? 'text-[#f87171]' : 'text-[#34d399]'}>
                  {current.statusText}
                </span>
              </span>
              <span className={current.isSpike ? 'text-[#f87171]' : 'text-[#fbbf24]'}>
                {current.msText}
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

function AlertDeliveryCard() {
  const filterId = useId()
  const reduced = useReducedMotion()
  const [step, setStep] = useState(reduced ? 9 : 0)
  const [cycle, setCycle] = useState(0)

  const replay = useCallback(() => setCycle((c) => c + 1), [])

  useEffect(() => {
    if (reduced) {
      setStep(9)
      return
    }
    const timers: ReturnType<typeof setTimeout>[] = []
    const at = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms))

    setStep(0)
    at(() => setStep(1), 350)  // Slack inflight
    at(() => setStep(2), 850)  // Slack 200
    at(() => setStep(3), 1050) // Ops inflight
    at(() => setStep(4), 1550) // Ops 200
    at(() => setStep(5), 1750) // Email queued
    at(() => setStep(6), 2350) // Email delivered
    at(() => setStep(7), 2750) // Recovery dot 1
    at(() => setStep(8), 3150) // Recovery dot 2
    at(() => setStep(9), 3550) // Recovery dot 3 + RESOLVED
    at(() => setCycle((c) => c + 1), 7600)

    return () => timers.forEach(clearTimeout)
  }, [cycle, reduced])

  const isResolved = step >= 9

  return (
    <article className={CARD_CLASS}>
      <div className={COPY_CLASS}>
        <h3 className="font-display text-[21px] leading-[28px] font-semibold tracking-[-0.02em] text-foreground">
          Route, recover, review
        </h3>
        <p className="mt-2.5 max-w-[500px] text-[14.5px] leading-[1.62] text-ink-muted">
          Webhook and email channels fire on every state change. When a probe recovers, the incident resolves
          itself with a full timeline and duration.
        </p>
      </div>
      <div className={cn(STAGE_CLASS, isResolved && 'state-resolved')}>
        <StageBackdrop filterId={filterId} state={isResolved ? 'resolved' : undefined} />
        <div className="pw-terminal">
          <TerminalHeader
            title="alert delivery"
            onReplay={replay}
            replayLabel="Replay alert delivery"
          />
          <div className="pw-term-body">
            <div>
              <div className={cn('pw-cli-line', step >= 1 && 'show')}>
                <span>
                  <span className="text-[#fbbf24]">POST</span> hooks.slack.com/services/..
                </span>
                <span>
                  {step >= 2 ? (
                    <>
                      <span className="text-[#34d399]">200</span> 84ms
                    </>
                  ) : (
                    <span className="inline-block h-1 w-11 overflow-hidden rounded-full bg-white/[0.08] align-middle">
                      <span
                        className="pw-inflight-fill"
                        style={{ width: step >= 1 ? '100%' : '0%' }}
                      />
                    </span>
                  )}
                </span>
              </div>
              <div className={cn('pw-cli-line', step >= 3 && 'show')}>
                <span>
                  <span className="text-[#fbbf24]">POST</span> ops.pulsewave.dev/hooks/..
                </span>
                <span>
                  {step >= 4 ? (
                    <>
                      <span className="text-[#34d399]">200</span> 61ms
                    </>
                  ) : (
                    <span className="inline-block h-1 w-11 overflow-hidden rounded-full bg-white/[0.08] align-middle">
                      <span
                        className="pw-inflight-fill"
                        style={{ width: step >= 3 ? '100%' : '0%' }}
                      />
                    </span>
                  )}
                </span>
              </div>
              <div className={cn('pw-cli-line', step >= 5 && 'show')}>
                <span>
                  <span className="text-[#fbbf24]">MAIL</span> oncall@pulsewave.dev
                </span>
                <span>
                  {step >= 6 ? (
                    <>
                      <span className="text-[#71717a]">queued →</span>{' '}
                      <span className="text-[#34d399]">delivered</span>
                    </>
                  ) : (
                    <span className="text-[#fbbf24]">queued</span>
                  )}
                </span>
              </div>
            </div>
            <div
              className={cn(
                'pw-cli-line mt-2.5 border-t border-white/[0.06] pt-2',
                step >= 7 && 'show',
              )}
            >
              <span>
                <span className="mr-1.5 inline-flex items-center gap-[5px]" aria-hidden="true">
                  <span className={cn('pw-rec-dot', step >= 7 && 'lit')} />
                  <span className={cn('pw-rec-dot', step >= 8 && 'lit')} />
                  <span className={cn('pw-rec-dot', step >= 9 && 'lit')} />
                </span>
                {isResolved ? (
                  <>
                    <span className="text-[#34d399]">RESOLVED</span> 17m 48s{' '}
                    <span className="text-[#71717a]">3 healthy checks</span>
                  </>
                ) : (
                  <span className="text-[#71717a]">verifying recovery checks...</span>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

export function PlatformFeatures() {
  return (
    <div className="flex flex-col gap-px bg-border">
      <div className="grid grid-cols-1 gap-px bg-border lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-y-0">
        <ProbeRunCard />
        <ThresholdLogCard />
      </div>
      <div className="grid grid-cols-1 gap-px bg-border lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-y-0">
        <LatencyContextCard />
        <AlertDeliveryCard />
      </div>
    </div>
  )
}
