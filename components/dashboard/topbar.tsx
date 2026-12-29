'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { ChevronsLeftIcon, MenuIcon, PlusIcon, SearchIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme-toggle'
import { titleForPath } from '@/components/dashboard/nav-items'
import { useUiStore } from '@/lib/stores/ui-store'

export function LiveStreamPill() {
  return (
    <span className="hidden items-center gap-2 rounded-[6px] border border-success/25 bg-success/[0.07] px-2.5 py-1.5 font-mono text-[11px] leading-4 font-medium tracking-[0.04em] uppercase xl:inline-flex">
      <span className="relative flex size-1.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:hidden" />
        <span className="relative inline-flex size-1.5 rounded-full bg-success" />
      </span>
      <span className="text-ink-muted">Live stream</span>
      <span className="text-ink-subtle">/</span>
      <span className="font-semibold text-success">Connected</span>
    </span>
  )
}

export function Topbar() {
  const pathname = usePathname()
  const router = useRouter()
  const searchRef = useRef<HTMLInputElement>(null)

  const collapsed = useUiStore((state) => state.sidebarCollapsed)
  const toggleSidebar = useUiStore((state) => state.toggleSidebar)
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen)
  const query = useUiStore((state) => state.query)
  const setQuery = useUiStore((state) => state.setQuery)
  const openCreateMonitor = useUiStore((state) => state.openCreateMonitor)

  const { title, crumb } = titleForPath(pathname)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === 'Enter' && pathname !== '/console') {
      router.push('/console')
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 lg:px-8">
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-ink-muted lg:hidden"
          aria-label="Open navigation"
          onClick={() => setMobileNavOpen(true)}
        >
          <MenuIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="hidden text-ink-muted lg:inline-flex"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={toggleSidebar}
        >
          <ChevronsLeftIcon className={collapsed ? 'rotate-180 transition-transform' : 'transition-transform'} />
        </Button>

        <div className="min-w-0 flex-1">
          <p className="eyebrow hidden text-ink-subtle sm:block">pulsewave / {crumb}</p>
          <h1 className="truncate font-display text-[17px] leading-6 font-medium tracking-[-0.01em]">{title}</h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="relative hidden md:block">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <label htmlFor="global-search" className="sr-only">
              Search monitors
            </label>
            <input
              ref={searchRef}
              id="global-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search monitors…"
              className="h-9 w-56 rounded-[8px] border border-border bg-surface pr-3 pl-8 text-sm text-foreground outline-none transition-colors placeholder:text-ink-subtle focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 xl:w-72 xl:pr-12"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded-[4px] border border-input px-1.5 font-mono text-[10px] leading-4 text-ink-subtle xl:block">
              ⌘K
            </kbd>
          </div>

          <LiveStreamPill />
          <ThemeToggle />

          <Button
            size="sm"
            onClick={openCreateMonitor}
            className="h-9 bg-gradient-to-br from-[#ffe082] to-[#f5b82e] px-3.5 text-sm font-semibold text-[#0b0904] shadow-none hover:opacity-90"
          >
            <PlusIcon />
            <span className="hidden sm:inline">New monitor</span>
            <span className="sm:hidden">New</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
