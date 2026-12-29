'use client'

import { useState } from 'react'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const PRESETS = [
  {
    id: 'http',
    label: 'HTTP',
    command: 'http  GET pulsewave.dev --every 60s --alert 3 fails',
  },
  {
    id: 'api',
    label: 'API',
    command: 'api   GET api.pulsewave.dev/health --every 30s',
  },
  {
    id: 'ping',
    label: 'PING',
    command: 'ping  edge.pulsewave.dev --every 5m --alert 2 fails',
  },
] as const

export function ProbeTabs() {
  const [activeId, setActiveId] = useState<(typeof PRESETS)[number]['id']>('api')
  const [copied, setCopied] = useState(false)
  const active = PRESETS.find((preset) => preset.id === activeId) ?? PRESETS[0]

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(active.command)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="w-full max-w-[620px] text-left">
      <div
        role="tablist"
        aria-label="Probe presets"
        className="flex items-stretch rounded-t-[8px] bg-surface px-1 sm:px-2"
      >
        {PRESETS.map((preset) => {
          const selected = preset.id === activeId
          return (
            <button
              key={preset.id}
              type="button"
              role="tab"
              id={`probe-tab-${preset.id}`}
              aria-selected={selected}
              aria-controls="probe-preset-panel"
              onClick={() => setActiveId(preset.id)}
              className={cn(
                'relative h-[49px] px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                selected ? 'text-foreground' : 'text-ink-subtle hover:text-ink-soft',
              )}
            >
              {preset.label}
              {selected && <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-[2px] bg-primary" />}
            </button>
          )
        })}
      </div>

      <div
        id="probe-preset-panel"
        role="tabpanel"
        aria-labelledby={`probe-tab-${active.id}`}
        className="flex items-center gap-3 rounded-b-[8px] bg-surface px-4 py-4 sm:px-5"
      >
        <code className="min-w-0 flex-1 overflow-x-auto font-mono text-[12px] leading-[22px] whitespace-pre text-foreground sm:text-[13px]">
          {active.command}
        </code>
        <button
          type="button"
          onClick={copyCommand}
          aria-label="Copy probe preset"
          className="grid size-8 shrink-0 place-items-center rounded-[6px] border border-border bg-background text-ink-muted transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {copied ? <CheckIcon className="size-4 text-success" /> : <CopyIcon className="size-4" />}
        </button>
      </div>
    </div>
  )
}
