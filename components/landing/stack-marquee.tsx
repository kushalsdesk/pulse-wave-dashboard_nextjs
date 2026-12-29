'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ActivityIcon,
  BracesIcon,
  GlobeIcon,
  LockIcon,
  NetworkIcon,
  WebhookIcon,
  type LucideIcon,
} from 'lucide-react'

interface StackItem {
  id: string
  label: string
  icon: LucideIcon
  title: string
  blurb: string
  usage: string
}

const STACK: StackItem[] = [
  {
    id: 'http',
    label: 'HTTP',
    icon: GlobeIcon,
    title: 'HTTP pages',
    blurb: 'Status code, redirect chain and TLS handshake for any page on the web.',
    usage: 'GET https://pulsewave.dev --every 60s',
  },
  {
    id: 'api',
    label: 'REST API',
    icon: BracesIcon,
    title: 'REST & JSON APIs',
    blurb: 'Expect a 2xx response inside your latency budget, or open an incident.',
    usage: 'GET /v2/health --expect 2xx --every 30s',
  },
  {
    id: 'graphql',
    label: 'GraphQL',
    icon: NetworkIcon,
    title: 'GraphQL gateways',
    blurb: 'Probe the gateway URL directly; a failed resolver returns the exact status.',
    usage: 'POST /graphql --alert-after 3 failures',
  },
  {
    id: 'webhook',
    label: 'Webhooks',
    icon: WebhookIcon,
    title: 'Webhook delivery',
    blurb: 'Route confirmed outages and recoveries to any HTTPS endpoint you own.',
    usage: 'POST https://hooks.example.com/pulsewave',
  },
  {
    id: 'tls',
    label: 'TLS handshake',
    icon: LockIcon,
    title: 'TLS & certificates',
    blurb: 'Catch expired certificates and handshake timeouts before browsers do.',
    usage: 'TLS https://shop.example.com --fail-on cert',
  },
  {
    id: 'ping',
    label: 'PING',
    icon: ActivityIcon,
    title: 'Ping probes',
    blurb: 'The cheapest reachability check for edge hosts, from 10s to 1h.',
    usage: 'PING edge.example.com --every 5m',
  },
]

interface Placement {
  left: number
  top: number
}

const TRACK_CLASS =
  'inline-flex items-center gap-3 rounded-[8px] border border-border bg-surface px-5 py-3 font-mono text-[12px] leading-4 tracking-[0.3px] text-ink-muted uppercase shadow-[0_14px_26px_-20px_rgba(0,0,0,0.95)] transition-colors duration-200 outline-none hover:border-primary/50 hover:text-foreground focus-visible:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring/40'

export function StackMarquee() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const closeTimer = useRef<number | null>(null)
  const [active, setActive] = useState<StackItem | null>(null)
  const [placement, setPlacement] = useState<Placement>({ left: 0, top: 0 })
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    return () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current)
    }
  }, [])

  function measure(element: HTMLElement) {
    const wrap = wrapRef.current
    if (!wrap) return
    const wrapRect = wrap.getBoundingClientRect()
    const tileRect = element.getBoundingClientRect()
    const half = 156
    const center = tileRect.left - wrapRect.left + tileRect.width / 2
    setPlacement({
      left: Math.max(half, Math.min(wrapRect.width - half, center)),
      top: tileRect.top - wrapRect.top - 12,
    })
  }

  function show(item: StackItem, element: HTMLElement) {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
    measure(element)
    // Hover pauses the marquee; re-measure a frame later so the caret lands on
    // the tile's resting position.
    window.requestAnimationFrame(() => measure(element))
    setActive(item)
    setLeaving(false)
  }

  function hide() {
    setLeaving(true)
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => {
      setActive(null)
      setLeaving(false)
      closeTimer.current = null
    }, 170)
  }

  const ActiveIcon = active?.icon

  return (
    <div ref={wrapRef} className="relative">
      <div className="marquee border-t border-border py-10">
        <div className="marquee-track">
          {[0, 1].map((group) => (
            <ul
              key={group}
              aria-hidden={group === 1 ? 'true' : undefined}
              className="flex shrink-0 items-center gap-12 pr-12"
            >
              {STACK.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      tabIndex={group === 1 ? -1 : 0}
                      aria-describedby={active?.id === item.id ? 'stack-popover' : undefined}
                      onMouseEnter={(event) => show(item, event.currentTarget)}
                      onMouseLeave={hide}
                      onFocus={(event) => show(item, event.currentTarget)}
                      onBlur={hide}
                      className={TRACK_CLASS}
                    >
                      <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                      {item.label}
                    </button>
                  </li>
                )
              })}
            </ul>
          ))}
        </div>
      </div>

      {active && ActiveIcon && (
        <div
          id="stack-popover"
          role="tooltip"
          data-leaving={leaving ? 'true' : 'false'}
          className="stack-popover z-30 w-[304px]"
          style={{ left: placement.left, top: placement.top }}
        >
          <div className="rounded-[8px] border border-border bg-popover p-4 shadow-[0_28px_70px_-30px_rgba(0,0,0,0.85)]">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-[4px] border border-border bg-surface text-primary">
                <ActiveIcon className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[10px] leading-4 tracking-[0.3px] text-ink-subtle uppercase">
                  {active.label}
                </p>
                <p className="truncate text-sm leading-5 font-medium text-foreground">{active.title}</p>
              </div>
            </div>
            <p className="mt-3 text-[13px] leading-5 text-ink-muted">{active.blurb}</p>
            <p className="mt-3 flex items-start gap-2 rounded-[6px] border border-border bg-surface px-2.5 py-2 font-mono text-[11px] leading-4 text-ink-soft">
              <span className="text-primary">$</span>
              <span className="min-w-0 break-words">{active.usage}</span>
            </p>
          </div>
          <span
            aria-hidden="true"
            className="absolute -bottom-[5px] left-1/2 size-2.5 -translate-x-1/2 rotate-45 border-r border-b border-border bg-popover"
          />
        </div>
      )}
    </div>
  )
}
