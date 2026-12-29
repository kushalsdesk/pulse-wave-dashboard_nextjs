'use client'

import { useState } from 'react'
import { Loader2Icon, SaveIcon } from 'lucide-react'
import { toast } from 'sonner'
import { updateSettingsAction } from '@/app/actions/settings'
import { FieldError } from '@/components/form/field-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { formatInterval } from '@/lib/format'
import type { WorkspaceSettings } from '@/lib/mock-data'
import { fieldErrorsFrom, settingsSchema } from '@/lib/validation'

interface NumberFieldProps {
  id: string
  label: string
  hint: string
  value: string
  suffix: string
  error?: string
  min: number
  max: number
  onChange: (value: string) => void
}

function NumberField({ id, label, hint, value, suffix, error, min, max, onChange }: NumberFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative w-[168px]">
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={1}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-hint`}
          className="h-10 pr-12 pl-3.5 font-mono text-[13px] tabular-nums"
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-[11px] text-muted-foreground">
          {suffix}
        </span>
      </div>
      <div id={`${id}-hint`} className="min-h-5">
        <FieldError message={error} />
        {!error && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
      </div>
    </div>
  )
}

export function SettingsForm({ settings }: { settings: WorkspaceSettings }) {
  const [defaultInterval, setDefaultInterval] = useState(String(settings.defaultIntervalSec))
  const [failureThreshold, setFailureThreshold] = useState(String(settings.failureThreshold))
  const [timeout, setTimeoutValue] = useState(String(settings.timeoutMs))
  const [notifyEmail, setNotifyEmail] = useState(settings.notifyEmail)
  const [notifyOnRecovery, setNotifyOnRecovery] = useState(settings.notifyOnRecovery)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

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

    const toNumber = (value: string) => (value.trim() === '' ? Number.NaN : Number(value))
    const parsed = settingsSchema.safeParse({
      defaultIntervalSec: toNumber(defaultInterval),
      failureThreshold: toNumber(failureThreshold),
      timeoutMs: toNumber(timeout),
      notifyEmail,
      notifyOnRecovery,
    })

    if (!parsed.success) {
      setFieldErrors(fieldErrorsFrom(parsed.error))
      return
    }

    setSaving(true)
    const result = await updateSettingsAction(parsed.data)
    setSaving(false)

    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {})
      if (!result.fieldErrors) setFormError(result.message ?? 'Could not save settings')
      return
    }

    setFieldErrors({})
    toast.success('Workspace settings saved', {
      description: 'New monitors inherit these defaults on their next probe.',
    })
  }

  const intervalPreview = Number(defaultInterval)
  const intervalHint = Number.isFinite(intervalPreview) && intervalPreview >= 10
    ? `New monitors probe every ${formatInterval(Math.trunc(intervalPreview))}.`
    : 'Seconds between probes for new monitors (10–3600).'

  return (
    <section aria-labelledby="workspace-defaults-heading" className="panel-card">
      <div className="border-b border-border px-5 py-4">
        <h2 id="workspace-defaults-heading" className="font-display text-[24px] leading-[28px] font-medium tracking-[-0.01em]">
          Workspace defaults
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          Applied to newly created monitors and to the confirmation logic that opens incidents.
        </p>
      </div>

      <form noValidate onSubmit={handleSubmit}>
        <div className="flex flex-col gap-5 p-5">
          {formError && (
            <p role="alert" className="rounded-[8px] border border-danger/25 bg-danger/10 px-3 py-2 text-sm text-danger">
              {formError}
            </p>
          )}

          <NumberField
            id="settings-interval"
            label="Default interval"
            hint={intervalHint}
            value={defaultInterval}
            suffix="sec"
            min={10}
            max={3600}
            error={fieldErrors.defaultIntervalSec}
            onChange={(value) => {
              setDefaultInterval(value)
              clearError('defaultIntervalSec')
            }}
          />

          <NumberField
            id="settings-threshold"
            label="Failure threshold"
            hint="Consecutive failed probes before a suspected outage is confirmed."
            value={failureThreshold}
            suffix="fails"
            min={1}
            max={10}
            error={fieldErrors.failureThreshold}
            onChange={(value) => {
              setFailureThreshold(value)
              clearError('failureThreshold')
            }}
          />

          <NumberField
            id="settings-timeout"
            label="Probe timeout"
            hint="A probe that runs longer than this is recorded as ETIMEDOUT."
            value={timeout}
            suffix="ms"
            min={500}
            max={30000}
            error={fieldErrors.timeoutMs}
            onChange={(value) => {
              setTimeoutValue(value)
              clearError('timeoutMs')
            }}
          />

          <div className="flex flex-col gap-4 border-t border-border pt-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Label htmlFor="settings-notify-email" className="text-sm">
                  Email notifications
                </Label>
                <p id="settings-notify-email-hint" className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Allow incidents to fan out to email channels as well as webhooks.
                </p>
              </div>
              <Switch
                id="settings-notify-email"
                checked={notifyEmail}
                onCheckedChange={setNotifyEmail}
                aria-describedby="settings-notify-email-hint"
              />
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <Label htmlFor="settings-notify-recovery" className="text-sm">
                  Notify on recovery
                </Label>
                <p id="settings-notify-recovery-hint" className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Send a follow-up message whenever an open incident resolves on its own.
                </p>
              </div>
              <Switch
                id="settings-notify-recovery"
                checked={notifyOnRecovery}
                onCheckedChange={setNotifyOnRecovery}
                aria-describedby="settings-notify-recovery-hint"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border bg-muted/40 px-5 py-3">
          <Button type="submit" disabled={saving} className="h-9">
            {saving ? <Loader2Icon className="animate-spin" /> : <SaveIcon />}
            {saving ? 'Saving…' : 'Save settings'}
          </Button>
        </div>
      </form>
    </section>
  )
}
