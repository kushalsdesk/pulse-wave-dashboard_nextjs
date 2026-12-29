'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { MenuIcon, SearchIcon, XIcon } from 'lucide-react'
import { PulseWordmark } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '#how', label: 'How it works' },
  { href: '#platform', label: 'Platform' },
  { href: '#console', label: 'Console' },
  { href: '#get-started', label: 'Get started' },
]

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function handleScroll() {
      const next = window.scrollY > 16
      setScrolled(next)
      if (!next) setOpen(false)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header className="sticky top-0 z-50 px-4 pt-3 sm:px-6">
      <div
        className={cn(
          'mx-auto flex max-w-[1392px] items-center gap-3 rounded-[8px] border border-border bg-background/85 backdrop-blur-xl transition-[height,padding,box-shadow] duration-200 ease-out sm:gap-4',
          scrolled
            ? 'h-12 px-3 shadow-[0_10px_30px_-14px_rgba(0,0,0,0.65)] sm:px-4'
            : 'h-16 px-4 sm:px-5',
        )}
      >
        <Link
          href="/"
          aria-label="PulseWave home"
          className="shrink-0 rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <PulseWordmark />
        </Link>

        {/* Section links stay in the bar — they only tighten up when the navbar shrinks */}
        <nav aria-label="Landing" className="hidden items-center lg:flex">
          {LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={cn(
                'text-foreground/90 transition-[font-size,padding] duration-200 hover:text-foreground',
                scrolled ? 'px-2 py-1 text-[13px] leading-5' : 'px-3 py-2 text-base',
              )}
            >
              {item.label}
            </a>
          ))}
          {!scrolled && <span className="px-3 py-2 text-base text-ink-subtle">v2.4.0</span>}
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {!scrolled && (
            <Link
              href="/console"
              aria-label="Search in the console"
              className="hidden h-[38px] w-[135px] items-center gap-2 rounded-[8px] border border-border bg-surface px-2.5 text-sm text-ink-subtle transition-colors hover:border-input hover:text-ink-soft md:inline-flex"
            >
              <SearchIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Search</span>
              <kbd className="ml-auto rounded-[4px] border border-input px-1 py-px font-mono text-[10px] leading-[14px] text-ink-subtle">
                ⌘K
              </kbd>
            </Link>
          )}

          <ThemeToggle />

          <Button
            nativeButton={false}
            render={<Link href="/console" />}
            className={cn(
              'font-medium transition-[height,padding] duration-200',
              scrolled ? 'h-8 px-3 text-sm' : 'h-9 px-4 text-sm',
              !scrolled && 'hidden sm:inline-flex',
            )}
          >
            Console
          </Button>

          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="landing-mobile-nav"
            onClick={() => setOpen((value) => !value)}
            className="text-ink-muted hover:text-foreground lg:hidden"
          >
            {open ? <XIcon /> : <MenuIcon />}
          </Button>
        </div>
      </div>

      {open && (
        <div
          id="landing-mobile-nav"
          className="mx-auto mt-2 max-w-[1392px] overflow-hidden rounded-[8px] border border-border bg-background/95 p-2 shadow-[0_24px_50px_-20px_rgba(0,0,0,0.65)] backdrop-blur-xl lg:hidden"
        >
          <nav aria-label="Landing menu" className="flex flex-col">
            {LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex h-10 items-center rounded-[6px] px-3 text-sm text-ink-soft transition-colors hover:bg-surface hover:text-foreground"
              >
                {item.label}
              </a>
            ))}
            <Link
              href="/console"
              onClick={() => setOpen(false)}
              className="flex h-10 items-center rounded-[6px] px-3 text-sm text-ink-soft transition-colors hover:bg-surface hover:text-foreground sm:hidden"
            >
              Console
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}
