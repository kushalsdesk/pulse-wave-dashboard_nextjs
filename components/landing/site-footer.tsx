import Link from 'next/link'
import { ActivityIcon, BookOpenIcon, RssIcon } from 'lucide-react'

const FOOTER_COLUMNS: {
  heading: string
  items: { label: string; href: string; tag?: string }[]
}[] = [
  {
    heading: 'Product',
    items: [
      { label: 'Overview', href: '/console' },
      { label: 'Monitors', href: '/console/monitors' },
      { label: 'Incidents', href: '/console/incidents' },
      { label: 'Settings', href: '/console/settings' },
    ],
  },
  {
    heading: 'Resources',
    items: [
      { label: 'How it works', href: '/#how' },
      { label: 'Platform', href: '/#platform' },
      { label: 'Inside the console', href: '/#console' },
      { label: 'Get started', href: '/#get-started' },
    ],
  },
  {
    heading: 'Account',
    items: [
      { label: 'Sign in', href: '/login' },
      { label: 'Create account', href: '/login' },
      { label: 'Open console', href: '/console' },
    ],
  },
  {
    heading: 'Versions',
    items: [
      { label: 'v2.4.0 — console', href: '/console', tag: 'LATEST' },
      { label: 'Self-hosted', href: '/console' },
      { label: 'Demo workspace', href: '/login' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="pw-footer relative z-10 border-t border-border bg-background">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6">
        <div className="relative lg:border-x lg:border-border">
          <div className="grid grid-cols-1 gap-9 px-5 pt-11 pb-9 sm:grid-cols-2 sm:px-9 md:pt-[58px] md:pb-[46px] lg:grid-cols-[1.7fr_repeat(4,1fr)]">
            {/* Brand Column */}
            <div className="sm:col-span-2 lg:col-span-1">
              <Link href="/" className="pw-brand-head mb-3.5 inline-flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="pw-brand-icon-box flex size-7 items-center justify-center rounded-[7px] bg-gradient-to-br from-[#fbbf24] to-[#d97706] shadow-[0_0_18px_-2px_rgba(245,158,11,0.45)]"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#09090b"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="22 12 18 12 15 20 9 4 6 12 2 12" />
                  </svg>
                </span>
                <span className="font-display text-[16px] font-bold tracking-[-0.02em] text-foreground">
                  PulseWave
                </span>
              </Link>

              <p className="mb-[18px] max-w-[270px] text-[13.5px] leading-[1.6] text-ink-muted">
                Self-hosted uptime, latency and incident monitoring for teams that run their own infrastructure.
              </p>

              <Link
                href="/console"
                className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-[5px] font-mono text-[11px] text-ink-soft transition-colors hover:border-[#34d399]/50"
              >
                <span className="pw-pulse-dot emerald" aria-hidden="true" />
                <span>All edge probes operational · 41ms avg</span>
              </Link>

              <div className="font-mono text-[11px] tracking-[0.08em] text-ink-subtle uppercase">
                HTTP · API · PING · V2.4.0
              </div>
            </div>

            {FOOTER_COLUMNS.map((column) => (
              <nav key={column.heading} aria-label={column.heading}>
                <h2 className="mb-4 font-mono text-[11px] font-semibold tracking-[0.1em] text-ink-subtle uppercase">
                  {column.heading}
                </h2>
                <ul className="flex flex-col gap-[11px]">
                  {column.items.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="pw-foot-link text-[13.5px] text-ink-muted hover:text-foreground"
                      >
                        <span>{item.label}</span>
                        {item.tag && (
                          <span className="rounded-[4px] border border-[#f59e0b]/[0.35] bg-[#f59e0b]/[0.16] px-[5px] py-px font-mono text-[9.5px] font-semibold text-[#8f6000] dark:text-[#fef08a]">
                            {item.tag}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          {/* Bottom Utility Bar */}
          <div className="relative z-[2] flex flex-wrap items-center justify-between gap-4 border-t border-border px-5 pt-5 pb-6 text-[12.5px] text-ink-muted sm:px-9">
            <div>© 2026 PulseWave · Open-source under MIT License</div>
            <div className="flex flex-wrap items-center gap-[18px]">
              <div className="inline-flex items-center gap-3">
                <a
                  href="https://github.com/Infer-dot/pulsewave-engine-api"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  title="GitHub"
                  className="inline-flex rounded-[6px] p-1 text-ink-muted transition-colors hover:bg-[#f59e0b]/[0.08] hover:text-primary"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                    />
                  </svg>
                </a>
                <Link
                  href="/#how"
                  aria-label="Documentation"
                  title="Documentation"
                  className="inline-flex rounded-[6px] p-1 text-ink-muted transition-colors hover:bg-[#f59e0b]/[0.08] hover:text-primary"
                >
                  <BookOpenIcon className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/console/incidents"
                  aria-label="Status Feed"
                  title="Status Feed"
                  className="inline-flex rounded-[6px] p-1 text-ink-muted transition-colors hover:bg-[#f59e0b]/[0.08] hover:text-primary"
                >
                  <ActivityIcon className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/#platform"
                  aria-label="Webhook Docs"
                  title="Webhook Docs"
                  className="inline-flex rounded-[6px] p-1 text-ink-muted transition-colors hover:bg-[#f59e0b]/[0.08] hover:text-primary"
                >
                  <RssIcon className="size-4" aria-hidden="true" />
                </Link>
              </div>
              <span className="font-mono text-[11px] text-ink-subtle">Built for teams on call</span>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pw-footer-watermark text-foreground/[0.045] dark:text-white/[0.035]"
          >
            PULSEWAVE
          </div>
        </div>
      </div>
    </footer>
  )
}
