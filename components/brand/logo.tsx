import { cn } from '@/lib/utils'

export function PulseMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'gold-texture relative grid size-[26px] shrink-0 place-items-center overflow-hidden rounded-[6px] text-[#1a1204] ring-1 ring-[#1a1204]/20',
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" className="relative size-[17px]">
        <path
          d="M2.5 13h3.2l2.1-6.5 4.3 12 2.6-7.5 1.7 2h5.1"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

export function PulseWordmark({
  className,
  compact = false,
  inverted = false,
}: {
  className?: string
  compact?: boolean
  inverted?: boolean
}) {
  return (
    <span className={cn('flex items-center gap-2', className)}>
      <PulseMark />
      {!compact && (
        <span
          className={cn(
            'font-display text-[19px] leading-none font-semibold tracking-[-0.015em]',
            inverted ? 'text-white' : 'text-foreground',
          )}
        >
          PulseWave
        </span>
      )}
    </span>
  )
}
