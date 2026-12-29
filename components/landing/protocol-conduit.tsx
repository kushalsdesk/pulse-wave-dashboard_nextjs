'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ActivityIcon, BracesIcon, GlobeIcon, MailIcon, WebhookIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type ProtoKey = 'http' | 'api' | 'ping'
type DestKey = 'webhook' | 'email'

const PROTO_ORDER: ProtoKey[] = ['http', 'api', 'ping']

const DEFAULT_TEL: Record<ProtoKey | DestKey, string> = {
  http: 'GET /health · 200 OK · 41ms',
  api: 'JSON · 200 OK · 118ms',
  ping: 'ICMP · 0% loss · 14ms',
  webhook: 'POST · 200 OK · 64ms · signed',
  email: 'SMTP/TLS · delivered · 1.2s',
}

function nextTelemetry(key: ProtoKey | DestKey): string {
  if (key === 'http') return `GET /health · 200 OK · ${36 + Math.floor(Math.random() * 14)}ms`
  if (key === 'api') return `JSON · 200 OK · ${104 + Math.floor(Math.random() * 28)}ms`
  if (key === 'ping') return `ICMP · 0% loss · ${11 + Math.floor(Math.random() * 7)}ms`
  if (key === 'webhook')
    return `POST · 200 OK · ${54 + Math.floor(Math.random() * 22)}ms · signed`
  return `SMTP/TLS · delivered · ${(1.0 + Math.random() * 0.4).toFixed(1)}s`
}

interface PulseItem {
  el: SVGCircleElement
  pathEl: SVGPathElement
  totalLen: number
  progress: number
  speed: number
  onArrive?: () => void
}

export function ProtocolConduit() {
  const glowId = useId()
  const grainId = useId()

  const pulsesLayerRef = useRef<SVGGElement>(null)
  const nodeBoxRef = useRef<SVGRectElement>(null)
  const nodeTextRef = useRef<SVGTextElement>(null)
  const busRefs = useRef<Record<ProtoKey | DestKey, SVGPathElement | null>>({
    http: null,
    api: null,
    ping: null,
    webhook: null,
    email: null,
  })
  const activePulsesRef = useRef<PulseItem[]>([])
  const nodeFlareRef = useRef(0)
  const flashTimersRef = useRef<Partial<Record<ProtoKey | DestKey, ReturnType<typeof setTimeout>>>>({})
  const protoIdxRef = useRef(0)

  const [firing, setFiring] = useState<Partial<Record<ProtoKey | DestKey, boolean>>>({})
  const [telemetry, setTelemetry] = useState<Record<ProtoKey | DestKey, string>>(DEFAULT_TEL)

  const flashTile = useCallback((key: ProtoKey | DestKey, duration = 1100) => {
    setFiring((prev) => ({ ...prev, [key]: true }))
    const prevTimer = flashTimersRef.current[key]
    if (prevTimer) clearTimeout(prevTimer)
    flashTimersRef.current[key] = setTimeout(() => {
      setFiring((prev) => ({ ...prev, [key]: false }))
    }, duration)
  }, [])

  const jitter = useCallback((key: ProtoKey | DestKey) => {
    setTelemetry((prev) => ({ ...prev, [key]: nextTelemetry(key) }))
  }, [])

  const spawnBeam = useCallback(
    (key: ProtoKey | DestKey, onArrive?: () => void) => {
      const pathEl = busRefs.current[key]
      const layer = pulsesLayerRef.current
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!pathEl || !layer || reduced) {
        onArrive?.()
        return
      }
      const totalLen = pathEl.getTotalLength()
      const startPt = pathEl.getPointAtLength(0)
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
      dot.setAttribute('cx', startPt.x.toFixed(2))
      dot.setAttribute('cy', startPt.y.toFixed(2))
      dot.setAttribute('r', '3.4')
      dot.setAttribute('fill', '#fef08a')
      dot.setAttribute('filter', `url(#${glowId})`)
      layer.appendChild(dot)

      activePulsesRef.current.push({
        el: dot,
        pathEl,
        totalLen,
        progress: 0,
        speed: 2.1,
        onArrive,
      })
    },
    [glowId],
  )

  const dispatchProtocol = useCallback(
    (protoKey: ProtoKey) => {
      jitter(protoKey)
      flashTile(protoKey, 1200)
      spawnBeam(protoKey, () => {
        nodeFlareRef.current = 1
        spawnBeam('webhook', () => {
          jitter('webhook')
          flashTile('webhook', 1100)
        })
        spawnBeam('email', () => {
          jitter('email')
          flashTile('email', 1100)
        })
      })
    },
    [flashTile, jitter, spawnBeam],
  )

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return

    let last = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const list = activePulsesRef.current

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]
        p.progress += dt * p.speed
        if (p.progress >= 1) {
          p.el.remove()
          list.splice(i, 1)
          p.onArrive?.()
          continue
        }
        const pt = p.pathEl.getPointAtLength(p.progress * p.totalLen)
        p.el.setAttribute('cx', pt.x.toFixed(2))
        p.el.setAttribute('cy', pt.y.toFixed(2))
      }

      if (nodeFlareRef.current > 0) {
        nodeFlareRef.current = Math.max(0, nodeFlareRef.current - dt * 2.4)
        const f = nodeFlareRef.current
        nodeBoxRef.current?.setAttribute(
          'stroke',
          f > 0.05 ? `rgba(245, 158, 11, ${(0.25 + f * 0.75).toFixed(2)})` : 'rgba(148,163,184,0.32)',
        )
        nodeTextRef.current?.setAttribute('fill', f > 0.15 ? '#f59e0b' : '#71717a')
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    const initTimer = setTimeout(() => dispatchProtocol('api'), 800)
    const loopTimer = setInterval(() => {
      dispatchProtocol(PROTO_ORDER[protoIdxRef.current])
      protoIdxRef.current = (protoIdxRef.current + 1) % PROTO_ORDER.length
    }, 4200)

    const timersMap = flashTimersRef.current
    return () => {
      cancelAnimationFrame(rafId)
      clearTimeout(initTimer)
      clearInterval(loopTimer)
      Object.values(timersMap).forEach((t) => t && clearTimeout(t))
      activePulsesRef.current.forEach((p) => p.el.remove())
      activePulsesRef.current = []
    }
  }, [dispatchProtocol])

  const renderTile = (
    key: ProtoKey | DestKey,
    label: string,
    Icon: React.ComponentType<{ className?: string }>,
    onClick: () => void,
    ariaLabel: string,
  ) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={cn(
        'pw-pc-tile flex h-[108px] cursor-pointer flex-col items-center justify-center gap-2 bg-background px-4 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
        firing[key] && 'is-firing bg-surface',
      )}
    >
      <div className="pw-pc-tile-glow" aria-hidden="true" />
      <svg className="pointer-events-none absolute inset-0 z-[1] size-full opacity-20 mix-blend-overlay" preserveAspectRatio="none" aria-hidden="true">
        <rect width="100%" height="100%" filter={`url(#${grainId})`} />
      </svg>
      <div className="pw-pc-tile-border" aria-hidden="true" />
      <div className="relative z-[3] flex items-center gap-2 text-ink-soft">
        <Icon className="size-4 text-primary" aria-hidden="true" />
        <span className="font-mono text-[12px] font-semibold tracking-[0.06em] text-foreground">
          {label}
        </span>
      </div>
      <span className="pw-pc-telemetry relative z-[3] font-mono text-[10px] text-ink-muted">
        {telemetry[key]}
      </span>
    </button>
  )

  return (
    <div className="mx-auto max-w-[1040px] px-5 py-20 sm:px-10 sm:py-24">
      {/* Shared SVG Defs */}
      <svg width="0" height="0" className="pointer-events-none absolute" aria-hidden="true">
        <defs>
          <filter id={grainId}>
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <filter id={glowId} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="2.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      {/* Architectural Diamond Divider */}
      <div className="relative mb-12 flex items-center justify-center" aria-hidden="true">
        <div className="h-px w-full bg-border" />
        <span className="absolute size-2.5 rotate-45 border border-primary/55 bg-background" />
      </div>

      <p className="text-center font-mono text-[12px] tracking-[0.3px] text-ink-subtle uppercase">
        Probe protocols
      </p>

      {/* 3-Column Ruled Grid: HTTP | API | PING */}
      <div className="mt-6 grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-3">
        {renderTile('http', 'HTTP', GlobeIcon, () => dispatchProtocol('http'), 'Trigger HTTP probe signal')}
        {renderTile('api', 'API', BracesIcon, () => dispatchProtocol('api'), 'Trigger API probe signal')}
        {renderTile('ping', 'PING', ActivityIcon, () => dispatchProtocol('ping'), 'Trigger PING probe signal')}
      </div>

      {/* Animated SVG Routing Bus + 3/3 Central Node */}
      <div className="relative hidden sm:block">
        <svg viewBox="0 0 900 112" preserveAspectRatio="none" className="block h-[112px] w-full" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="1.2" className="text-border">
            <path
              ref={(el) => {
                busRefs.current.http = el
              }}
              d="M 150 0 L 150 26 Q 150 48 172 48 L 450 48"
            />
            <path
              ref={(el) => {
                busRefs.current.api = el
              }}
              d="M 450 0 L 450 48"
            />
            <path
              ref={(el) => {
                busRefs.current.ping = el
              }}
              d="M 750 0 L 750 26 Q 750 48 728 48 L 450 48"
            />
            <path
              ref={(el) => {
                busRefs.current.webhook = el
              }}
              d="M 450 48 L 247 48 Q 225 48 225 70 L 225 112"
            />
            <path
              ref={(el) => {
                busRefs.current.email = el
              }}
              d="M 450 48 L 653 48 Q 675 48 675 70 L 675 112"
            />
          </g>

          <g ref={pulsesLayerRef} />

          <g transform="translate(450, 48)">
            <rect
              ref={nodeBoxRef}
              x="-24"
              y="-12"
              width="48"
              height="24"
              rx="6"
              fill="var(--surface)"
              stroke="rgba(148,163,184,0.32)"
              strokeWidth="1.2"
            />
            <text
              ref={nodeTextRef}
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#71717a"
              fontFamily="var(--font-mono)"
              fontSize="10"
              fontWeight="600"
            >
              3/3
            </text>
          </g>
        </svg>
        <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center font-mono text-[12px] tracking-[0.3px] text-ink-subtle uppercase">
          Alert destinations
        </p>
      </div>

      <p className="mt-10 mb-4 text-center font-mono text-[12px] tracking-[0.3px] text-ink-subtle uppercase sm:hidden">
        Alert destinations
      </p>

      {/* 2-Column Ruled Grid: WEBHOOK | EMAIL */}
      <div className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2">
        {renderTile(
          'webhook',
          'WEBHOOK',
          WebhookIcon,
          () => {
            jitter('webhook')
            flashTile('webhook', 1000)
          },
          'Test Webhook destination',
        )}
        {renderTile(
          'email',
          'EMAIL',
          MailIcon,
          () => {
            jitter('email')
            flashTile('email', 1000)
          },
          'Test Email destination',
        )}
      </div>
    </div>
  )
}
