'use client'

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { MoonIcon, SunIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Appearance switch: 40×22 track with a 16px knob. Both knob positions are always
 * rendered and swapped by the `dark:` class so server and client markup match;
 * only `aria-checked` waits for mount.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const isDark = mounted && resolvedTheme === 'dark'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Toggle color theme"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      className={cn(
        'relative inline-flex h-[22px] w-[40px] shrink-0 items-center rounded-[11px] border border-input bg-muted transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-[2px] flex size-[16px] -translate-y-1/2 items-center justify-center rounded-full bg-foreground text-background dark:hidden"
      >
        <SunIcon className="size-[11px]" />
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-[2px] hidden size-[16px] -translate-y-1/2 items-center justify-center rounded-full bg-foreground text-background dark:flex"
      >
        <MoonIcon className="size-[10px]" />
      </span>
    </button>
  )
}
