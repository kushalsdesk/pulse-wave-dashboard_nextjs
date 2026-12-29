'use client'

import { useState, useTransition } from 'react'
import { BellOffIcon, Loader2Icon, MailIcon, PlusIcon, Trash2Icon, WebhookIcon } from 'lucide-react'
import { toast } from 'sonner'
import { addChannelAction, deleteChannelAction, setChannelActiveAction } from '@/app/actions/channels'
import { FieldError } from '@/components/form/field-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import type { AlertChannel, ChannelType } from '@/lib/mock-data'
import { alertChannelInputSchema, fieldErrorsFrom } from '@/lib/validation'
import { cn } from '@/lib/utils'

const TYPE_OPTIONS: { value: ChannelType; label: string }[] = [
  { value: 'WEBHOOK', label: 'Webhook' },
  { value: 'EMAIL', label: 'Email' },
]

const DESTINATION_COPY: Record<ChannelType, { placeholder: string; hint: string; label: string }> = {
  WEBHOOK: {
    placeholder: 'https://hooks.example.com/pulsewave',
    hint: 'We POST a JSON payload to this URL whenever the monitor changes state. Private addresses are rejected.',
    label: 'webhook URL',
  },
  EMAIL: {
    placeholder: 'oncall@example.com',
    hint: 'We email this address when the monitor goes down, is confirmed, or recovers.',
    label: 'email address',
  },
}

export function AlertChannelsPanel({
  monitorId,
  channels,
}: {
  monitorId: string
  channels: AlertChannel[]
}) {
  const [type, setType] = useState<ChannelType>('WEBHOOK')
  const [destination, setDestination] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const copy = DESTINATION_COPY[type]

  async function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const parsed = alertChannelInputSchema.safeParse({ type, destination })
    if (!parsed.success) {
      setFieldErrors(fieldErrorsFrom(parsed.error))
      return
    }

    setAdding(true)
    const result = await addChannelAction(monitorId, parsed.data)
    setAdding(false)

    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {})
      if (!result.fieldErrors) setFormError(result.message ?? 'Could not add this channel')
      return
    }

    toast.success('Alert channel added', {
      description: `${type === 'WEBHOOK' ? 'Webhook' : 'Email'} alerts will fire for this monitor.`,
    })
    setDestination('')
    setFieldErrors({})
    setFormError(null)
  }

  function handleToggle(channel: AlertChannel, next: boolean) {
    setPendingId(channel.id)
    startTransition(async () => {
      const result = await setChannelActiveAction(channel.monitorId, channel.id, next)
      setPendingId(null)
      if (!result.ok) {
        toast.error('Could not update this channel', { description: result.message })
        return
      }
      toast.success(next ? 'Alerts resumed' : 'Alerts muted', {
        description: `${channel.destination} ${next ? 'will receive' : 'will no longer receive'} state changes.`,
      })
    })
  }

  function handleDelete(channel: AlertChannel) {
    setPendingId(channel.id)
    startTransition(async () => {
      const result = await deleteChannelAction(channel.monitorId, channel.id)
      setPendingId(null)
      if (!result.ok) {
        toast.error('Could not remove this channel', { description: result.message })
        return
      }
      toast.success('Alert channel removed', { description: channel.destination })
    })
  }

  return (
    <div className="flex flex-col">
      {channels.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-10 text-center">
          <span className="grid size-11 place-items-center rounded-[8px] border border-border bg-muted/50 text-muted-foreground">
            <BellOffIcon className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-base font-medium">No alert channels yet</h3>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
            Nobody is being notified when this monitor fails. Add a webhook or an email below.
          </p>
        </div>
      ) : (
        <ul aria-label="Configured alert channels" className="divide-y divide-border">
          {channels.map((channel) => {
            const busy = pendingId === channel.id
            const isWebhook = channel.type === 'WEBHOOK'
            return (
              <li key={channel.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-[6px] border border-border bg-surface text-ink-muted',
                  )}
                >
                  {isWebhook ? (
                    <WebhookIcon className="size-4" aria-hidden="true" />
                  ) : (
                    <MailIcon className="size-4" aria-hidden="true" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2">
                    <span className="font-mono text-[10px] leading-4 font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                      {channel.type}
                    </span>
                    {!channel.isActive && (
                      <span className="rounded border border-border px-1.5 py-px font-mono text-[9px] tracking-wide text-muted-foreground uppercase">
                        Muted
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[13px] text-foreground/90" title={channel.destination}>
                    {channel.destination}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Switch
                    checked={channel.isActive}
                    onCheckedChange={(checked) => handleToggle(channel, checked)}
                    disabled={busy}
                    aria-label={`${channel.isActive ? 'Mute' : 'Enable'} ${channel.type} alerts to ${channel.destination}`}
                  />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleDelete(channel)}
                    disabled={busy}
                    aria-label={`Delete ${channel.type} alert to ${channel.destination}`}
                    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    {busy ? <Loader2Icon className="animate-spin" /> : <Trash2Icon />}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <div className="border-t border-border bg-muted/25 px-4 py-5 sm:px-5">
        <h3 className="text-base font-medium">Add channel</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          Pick how PulseWave should reach you when this monitor changes state.
        </p>

        <form noValidate onSubmit={handleAdd} className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <Select
              items={TYPE_OPTIONS}
              value={type}
              onValueChange={(value) => {
                setType(value as ChannelType)
                setFieldErrors({})
                setFormError(null)
              }}
            >
              <SelectTrigger aria-label="Channel type" className="h-9 w-full bg-surface sm:w-[148px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="min-w-0 flex-1">
              <label htmlFor="channel-destination" className="sr-only">
                {copy.label}
              </label>
              <Input
                id="channel-destination"
                name="destination"
                autoComplete="off"
                spellCheck={false}
                inputMode={type === 'EMAIL' ? 'email' : 'url'}
                placeholder={copy.placeholder}
                value={destination}
                onChange={(event) => {
                  setDestination(event.target.value)
                  setFieldErrors({})
                  setFormError(null)
                }}
                aria-invalid={Boolean(fieldErrors.destination || formError)}
                aria-describedby="channel-destination-hint"
                className="font-mono text-[13px]"
              />
            </div>

            <Button type="submit" className="h-9 shrink-0" disabled={adding}>
              {adding ? <Loader2Icon className="animate-spin" /> : <PlusIcon />}
              Add channel
            </Button>
          </div>

          <div id="channel-destination-hint" className="min-h-5">
            <FieldError message={fieldErrors.destination ?? formError} />
            {!fieldErrors.destination && !formError && (
              <p className="text-xs leading-relaxed text-muted-foreground">{copy.hint}</p>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
