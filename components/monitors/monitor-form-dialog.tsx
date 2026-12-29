'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { createMonitorAction, updateMonitorAction } from '@/app/actions/monitors'
import { FieldError } from '@/components/form/field-error'
import { TYPE_ICONS } from '@/components/monitors/type-badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatInterval } from '@/lib/format'
import { MONITOR_TYPES, type MonitorType } from '@/lib/mock-data'
import { useUiStore } from '@/lib/stores/ui-store'
import { cn } from '@/lib/utils'
import { fieldErrorsFrom, monitorInputSchema, TYPE_HINTS } from '@/lib/validation'

const INTERVAL_CHIPS = [
  { label: '15s', value: 15 },
  { label: '30s', value: 30 },
  { label: '60s', value: 60 },
  { label: '5m', value: 300 },
]

export function MonitorFormDialog() {
  const router = useRouter()
  const open = useUiStore((state) => state.monitorDialog.open)
  const monitor = useUiStore((state) => state.monitorDialog.monitor)
  const closeMonitorDialog = useUiStore((state) => state.closeMonitorDialog)

  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [type, setType] = useState<MonitorType>('HTTP')
  const [interval, setIntervalValue] = useState('60')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const editing = Boolean(monitor)

  useEffect(() => {
    if (!open) return
    setFieldErrors({})
    setFormError(null)
    if (monitor) {
      setName(monitor.name)
      setUrl(monitor.url)
      setType(monitor.type)
      setIntervalValue(String(monitor.intervalSec))
    } else {
      setName('')
      setUrl('')
      setType('HTTP')
      setIntervalValue('60')
    }
  }, [open, monitor])

  function clearError(field: string) {
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const trimmedInterval = interval.trim()
    const intervalSec = trimmedInterval === '' ? Number.NaN : Number(trimmedInterval)
    const parsed = monitorInputSchema.safeParse({
      name,
      url,
      type,
      intervalSec: Number.isNaN(intervalSec) ? null : intervalSec,
    })

    if (!parsed.success) {
      setFieldErrors(fieldErrorsFrom(parsed.error))
      return
    }

    setSubmitting(true)
    const result = monitor ? await updateMonitorAction(monitor.id, parsed.data) : await createMonitorAction(parsed.data)
    setSubmitting(false)

    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {})
      setFormError(result.fieldErrors ? null : (result.message ?? 'Unable to save this monitor'))
      return
    }

    toast.success(monitor ? 'Monitor updated' : 'Monitor created', {
      description: monitor
        ? `${parsed.data.name} now probes every ${formatInterval(parsed.data.intervalSec)}.`
        : `First check for ${parsed.data.name} is already in flight.`,
    })
    closeMonitorDialog()
    if (!monitor && result.data?.id) {
      router.push(`/console/monitors/${result.data.id}`)
    }
  }

  const intervalHint = (() => {
    const value = Number(interval)
    if (!interval.trim() || Number.isNaN(value)) return 'Enter the check interval in seconds'
    return `We probe this endpoint every ${formatInterval(Math.trunc(value))}`
  })()

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) closeMonitorDialog()
      }}
    >
      <DialogContent className="gap-0 rounded-[8px] p-0 sm:max-w-[560px]">
        <form noValidate onSubmit={handleSubmit}>
          <div className="flex flex-col gap-5 p-5">
            <DialogHeader>
              <DialogTitle className="text-[15px]">{editing ? 'Edit monitor' : 'New monitor'}</DialogTitle>
              <DialogDescription>
                {editing
                  ? 'Changes apply to the next scheduled probe.'
                  : 'Point PulseWave at an endpoint and pick how often it should be probed.'}
              </DialogDescription>
            </DialogHeader>

            {formError && (
              <p
                role="alert"
                className="rounded-[8px] border border-danger/25 bg-danger/10 px-3 py-2 text-sm text-danger"
              >
                {formError}
              </p>
            )}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="monitor-form-name">Display name</Label>
              <Input
                id="monitor-form-name"
                name="name"
                autoComplete="off"
                placeholder="Checkout API"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  clearError('name')
                }}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'monitor-form-name-error' : undefined}
                className="h-10 rounded-[8px] px-3.5"
              />
              <FieldError id="monitor-form-name-error" message={fieldErrors.name} />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="monitor-url">Target URL</Label>
              <Input
                id="monitor-url"
                name="url"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                placeholder={TYPE_HINTS[type].placeholder}
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value)
                  clearError('url')
                }}
                aria-invalid={Boolean(fieldErrors.url)}
                aria-describedby="monitor-url-hint"
                className="h-10 rounded-[8px] px-3.5 font-mono text-[13px]"
              />
              <div id="monitor-url-hint" className="min-h-5">
                <FieldError message={fieldErrors.url} />
                {!fieldErrors.url && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Private ranges and localhost are blocked to prevent SSRF.
                  </p>
                )}
              </div>
            </div>

            <div role="radiogroup" aria-label="Probe type" className="flex flex-col gap-2">
              <p className="text-sm leading-none font-medium">Probe type</p>
              <div className="grid grid-cols-3 gap-2">
                {MONITOR_TYPES.map((option) => {
                  const active = type === option
                  const Icon = TYPE_ICONS[option]
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setType(option)
                        clearError('url')
                      }}
                      className={cn(
                        'flex flex-col gap-2 rounded-[8px] border p-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                        active
                          ? 'border-primary bg-primary/[0.08]'
                          : 'border-border bg-card/40 hover:bg-muted/50',
                      )}
                    >
                      <Icon className={cn('size-4', active ? 'text-primary' : 'text-muted-foreground')} aria-hidden="true" />
                      <span className="font-mono text-[11px] font-semibold tracking-[0.08em]">{option}</span>
                    </button>
                  )
                })}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{TYPE_HINTS[type].hint}</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="monitor-interval">Check interval</Label>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Input
                    id="monitor-interval"
                    name="intervalSec"
                    type="number"
                    inputMode="numeric"
                    min={10}
                    max={3600}
                    step={1}
                    value={interval}
                    onChange={(event) => {
                      setIntervalValue(event.target.value)
                      clearError('intervalSec')
                    }}
                    aria-invalid={Boolean(fieldErrors.intervalSec)}
                    aria-describedby="monitor-interval-hint"
                    className="h-10 w-28 rounded-[8px] pr-14 pl-3.5 font-mono text-[13px] tabular-nums"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-[11px] text-muted-foreground">
                    sec
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {INTERVAL_CHIPS.map((chip) => {
                    const active = Number(interval) === chip.value
                    return (
                      <button
                        key={chip.value}
                        type="button"
                        onClick={() => {
                          setIntervalValue(String(chip.value))
                          clearError('intervalSec')
                        }}
                        aria-pressed={active}
                        className={cn(
                          'h-8 rounded-[6px] border px-3 font-mono text-[11px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                          active
                            ? 'border-primary/50 bg-primary/10 text-primary'
                            : 'border-border bg-card/40 text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {chip.label}
                      </button>
                    )
                  })}
                </div>
              </div>
              <div id="monitor-interval-hint" className="min-h-5">
                <FieldError message={fieldErrors.intervalSec} />
                {!fieldErrors.intervalSec && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {intervalHint}. Allowed range: 10–3600 seconds.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/40 px-5 py-3">
            <p className="hidden font-mono text-[11px] text-muted-foreground sm:block">
              {editing ? monitor?.id : 'New monitor'}
            </p>
            <div className="ml-auto flex items-center gap-2">
              <Button type="button" variant="outline" onClick={closeMonitorDialog} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2Icon className="animate-spin" />}
                {editing ? 'Save changes' : 'Create monitor'}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
