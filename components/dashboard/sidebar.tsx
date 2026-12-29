'use client'

import { useTransition } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogOutIcon } from 'lucide-react'
import { signOutAction } from '@/app/actions/auth'
import { PulseWordmark } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { isNavActive, NAV_ITEMS } from '@/components/dashboard/nav-items'
import type { User } from '@/lib/mock-data'
import { useUiStore } from '@/lib/stores/ui-store'
import { cn } from '@/lib/utils'

const PROBE_REGIONS = [
  { name: 'eu-west', latency: '41ms' },
  { name: 'us-east', latency: '86ms' },
  { name: 'ap-south', latency: '132ms' },
]

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

interface SidebarBodyProps {
  user: User
  activeIncidents: number
  collapsed: boolean
  onNavigate?: () => void
}

function ProbeMeshCard() {
  return (
    <div className="mt-6 rounded-[8px] border border-border bg-surface p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-ink-muted uppercase">
          Probe mesh
        </span>
        <span className="relative flex size-1.5" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex size-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" />
        </span>
      </div>
      <ul className="mt-3 flex flex-col gap-1.5">
        {PROBE_REGIONS.map((region) => (
          <li key={region.name} className="flex items-center justify-between gap-2 font-mono text-[12px] leading-4">
            <span className="text-ink-muted">{region.name}</span>
            <span className="font-semibold text-foreground tabular-nums">{region.latency}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 border-t border-border pt-2.5 font-mono text-[11px] leading-4 text-ink-subtle">
        self-hosted · 3 regions live
      </p>
    </div>
  )
}

function SidebarBody({ user, activeIncidents, collapsed, onNavigate }: SidebarBodyProps) {
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()

  function handleSignOut() {
    startTransition(async () => {
      await signOutAction()
    })
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cn('flex h-16 items-center border-b border-border px-5', collapsed && 'justify-center px-2')}>
        <Link
          href="/console"
          onClick={onNavigate}
          className="rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          aria-label="PulseWave console overview"
        >
          <PulseWordmark compact={collapsed} />
        </Link>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-4 py-5">
        <p className={cn('eyebrow px-2 pb-2 text-ink-subtle', collapsed && 'sr-only')}>Workspace</p>
        <ul className="flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(pathname, item)
            const Icon = item.icon
            const link = (
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group relative flex h-9 items-center gap-2.5 rounded-[6px] px-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                  collapsed && 'justify-center px-0',
                  active
                    ? 'bg-primary/10 text-primary'
                    : 'text-ink-muted hover:bg-surface hover:text-foreground',
                )}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-primary"
                  />
                )}
                <Icon
                  className={cn(
                    'size-4 shrink-0',
                    active ? 'text-primary' : 'text-ink-subtle group-hover:text-foreground',
                  )}
                  aria-hidden="true"
                />
                {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                {!collapsed && item.href === '/console/incidents' && activeIncidents > 0 && (
                  <span
                    className="rounded-[4px] border border-danger/35 bg-danger/10 px-1.5 py-px font-mono text-[11px] leading-4 font-semibold text-danger tabular-nums"
                    aria-label={`${activeIncidents} open incidents`}
                  >
                    {activeIncidents}
                  </span>
                )}
              </Link>
            )

            if (!collapsed) return <li key={item.href}>{link}</li>

            return (
              <li key={item.href}>
                <Tooltip>
                  <TooltipTrigger render={link} />
                  <TooltipContent side="right" sideOffset={8}>
                    {item.label}
                    {item.href === '/console/incidents' && activeIncidents > 0 ? ` · ${activeIncidents} open` : ''}
                  </TooltipContent>
                </Tooltip>
              </li>
            )
          })}
        </ul>

        {!collapsed && <ProbeMeshCard />}
      </nav>

      <div className="border-t border-border p-4">
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            <Tooltip>
              <TooltipTrigger
                render={
                  <span
                    tabIndex={0}
                    className="grid size-8 place-items-center rounded-[4px] bg-surface font-mono text-[11px] font-medium text-foreground ring-1 ring-border"
                    aria-label={`${user.name}, ${user.email}`}
                  />
                }
              >
                {initialsOf(user.name)}
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={8}>
                <span className="block font-medium">{user.name}</span>
                <span className="block font-mono text-[11px] opacity-70">{user.email}</span>
              </TooltipContent>
            </Tooltip>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Sign out"
              onClick={handleSignOut}
              disabled={pending}
              className="text-ink-muted hover:text-foreground"
            >
              <LogOutIcon />
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <span className="gold-texture grid size-8 shrink-0 place-items-center rounded-[5px] font-mono text-[11px] font-bold text-[#1a1204]">
                {initialsOf(user.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm leading-5 font-semibold text-foreground">{user.name}</p>
                <p className="truncate font-mono text-[11px] leading-4 text-ink-muted">{user.email}</p>
              </div>
              <span className="rounded-[4px] border border-primary/35 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.04em] text-primary uppercase">
                {user.role}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              disabled={pending}
              className="mt-3 w-full justify-center border-border bg-surface/60 font-mono text-[11.5px] font-medium text-ink-muted hover:text-foreground"
            >
              <LogOutIcon className="size-3.5" />
              {pending ? 'Signing out…' : 'Sign out'}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

export function DesktopSidebar({ user, activeIncidents }: { user: User; activeIncidents: number }) {
  const collapsed = useUiStore((state) => state.sidebarCollapsed)

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-sidebar transition-[width] duration-200 lg:flex',
        collapsed ? 'w-[64px]' : 'w-[252px]',
      )}
    >
      <SidebarBody user={user} activeIncidents={activeIncidents} collapsed={collapsed} />
    </aside>
  )
}

export function MobileSidebar({ user, activeIncidents }: { user: User; activeIncidents: number }) {
  const mobileNavOpen = useUiStore((state) => state.mobileNavOpen)
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen)

  return (
    <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
      <SheetContent side="left" className="w-[276px] border-border bg-sidebar p-0 sm:max-w-[276px]">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <SidebarBody
          user={user}
          activeIncidents={activeIncidents}
          collapsed={false}
          onNavigate={() => setMobileNavOpen(false)}
        />
      </SheetContent>
    </Sheet>
  )
}
