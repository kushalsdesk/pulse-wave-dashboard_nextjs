'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircleIcon, EyeIcon, EyeOffIcon, Loader2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { signInAction, signUpAction } from '@/app/actions/auth'
import { DEMO_ACCOUNT } from '@/lib/mock-data'
import { fieldErrorsFrom, signInSchema, signUpSchema } from '@/lib/validation'
import { cn } from '@/lib/utils'

type Mode = 'sign-in' | 'sign-up'

const TABS: { value: Mode; label: string }[] = [
  { value: 'sign-in', label: 'Sign in' },
  { value: 'sign-up', label: 'Create account' },
]

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-sm leading-5 text-danger">
      <AlertCircleIcon className="mt-1 size-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  )
}

export function AuthForm() {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('sign-in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function switchMode(next: Mode) {
    setMode(next)
    setFieldErrors({})
    setFormError(null)
  }

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function fillDemoAccount() {
    setMode('sign-in')
    setEmail(DEMO_ACCOUNT.email)
    setPassword(DEMO_ACCOUNT.password)
    setFieldErrors({})
    setFormError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const payload = mode === 'sign-in' ? { email, password } : { name, email, password }
    const parsed = mode === 'sign-in' ? signInSchema.safeParse(payload) : signUpSchema.safeParse(payload)
    if (!parsed.success) {
      setFieldErrors(fieldErrorsFrom(parsed.error))
      return
    }

    setSubmitting(true)
    const result = mode === 'sign-in' ? await signInAction(parsed.data) : await signUpAction(parsed.data)

    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {})
      setFormError(result.fieldErrors ? null : (result.message ?? 'Unable to complete that request'))
      setSubmitting(false)
      return
    }

    router.replace('/console')
    router.refresh()
  }

  return (
    <div className="w-full max-w-[400px]">
      <div className="mb-7">
        <h1 className="text-[32px] leading-[40px] font-semibold tracking-[-0.02em]">
          {mode === 'sign-in' ? 'Welcome back' : 'Create your account'}
        </h1>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          {mode === 'sign-in'
            ? 'Sign in to watch uptime, latency and open incidents across every probe.'
            : 'Start monitoring in under a minute. Invite teammates whenever you are ready.'}
        </p>
      </div>

      <div role="tablist" aria-label="Authentication mode" className="mb-7 flex border-b border-border">
        {TABS.map((tab) => {
          const active = mode === tab.value
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              id={`auth-tab-${tab.value}`}
              aria-selected={active}
              aria-controls="auth-panel"
              onClick={() => switchMode(tab.value)}
              className={cn(
                'relative h-11 flex-1 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                active ? 'text-foreground' : 'text-ink-subtle hover:text-ink-soft',
              )}
            >
              {tab.label}
              {active && <span aria-hidden="true" className="absolute inset-x-0 -bottom-px h-[2px] bg-primary" />}
            </button>
          )
        })}
      </div>

      <form
        id="auth-panel"
        role="tabpanel"
        aria-labelledby={`auth-tab-${mode}`}
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        {formError && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-[8px] border border-danger/40 bg-danger/5 px-3 py-2.5 text-sm leading-6 text-danger"
          >
            <AlertCircleIcon className="mt-1 size-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </p>
        )}

        {mode === 'sign-up' && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="auth-name">Full name</Label>
            <Input
              id="auth-name"
              name="name"
              autoComplete="name"
              placeholder="Jordan Rivera"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                clearFieldError('name')
              }}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'auth-name-error' : undefined}
            />
            <FieldError id="auth-name-error" message={fieldErrors.name} />
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="auth-email">Work email</Label>
          <Input
            id="auth-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              clearFieldError('email')
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
          />
          <FieldError id="auth-email-error" message={fieldErrors.email} />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="auth-password">Password</Label>
            {mode === 'sign-up' && (
              <span className="font-mono text-[11px] text-ink-subtle">8+ characters</span>
            )}
          </div>
          <div className="relative">
            <Input
              id="auth-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
              placeholder="••••••••••"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                clearFieldError('password')
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-[4px] text-ink-subtle transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
            </button>
          </div>
          <FieldError id="auth-password-error" message={fieldErrors.password} />
        </div>

        <Button type="submit" disabled={submitting} className="mt-1 w-full">
          {submitting && <Loader2Icon className="animate-spin" />}
          {submitting ? 'Checking credentials…' : mode === 'sign-in' ? 'Sign in to PulseWave' : 'Create account'}
        </Button>
      </form>

      <div className="mt-7 flex items-center justify-between gap-3 rounded-[8px] border border-dashed border-border bg-surface p-4">
        <div className="min-w-0">
          <p className="text-sm font-medium">Demo workspace</p>
          <p className="mt-1 truncate font-mono text-[11px] text-ink-subtle">
            {DEMO_ACCOUNT.email} · {DEMO_ACCOUNT.password}
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={fillDemoAccount} className="shrink-0">
          Use demo
        </Button>
      </div>
    </div>
  )
}
