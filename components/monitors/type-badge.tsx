import { ActivityIcon, BracesIcon, GlobeIcon, type LucideIcon } from 'lucide-react'
import type { MonitorType } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

export const TYPE_ICONS: Record<MonitorType, LucideIcon> = {
  HTTP: GlobeIcon,
  API: BracesIcon,
  PING: ActivityIcon,
}

export function TypeBadge({ type, className }: { type: MonitorType; className?: string }) {
  const Icon = TYPE_ICONS[type]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] leading-4 font-medium tracking-[0.04em] text-ink-muted uppercase',
        className,
      )}
    >
      <Icon className="size-3 text-ink-subtle" aria-hidden="true" />
      {type}
    </span>
  )
}
