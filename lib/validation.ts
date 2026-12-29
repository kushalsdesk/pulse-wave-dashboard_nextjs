import { z } from 'zod'
import { CHANNEL_TYPES, MONITOR_TYPES, type MonitorType } from '@/lib/mock-data'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const BLOCKED_HOSTNAMES = new Set(['localhost', 'localhost.localdomain', 'metadata', 'metadata.google.internal'])
const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal', '.home.arpa', '.lan']

function isPrivateIpv4(hostname: string): boolean {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname)
  if (!match) return false
  const octets = match.slice(1).map(Number)
  if (octets.some((octet) => octet > 255)) return true
  const [a, b] = octets
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  )
}

function isPrivateIpv6(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, '').toLowerCase()
  if (!host.includes(':')) return false
  return (
    host === '::1' ||
    host === '::' ||
    host.startsWith('fe80') ||
    host.startsWith('fc') ||
    host.startsWith('fd') ||
    host.startsWith('::ffff:')
  )
}

/** Shared by the browser and the server so URL rules can never drift apart. */
export function monitorUrlError(value: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return 'Enter a complete URL, for example https://api.example.com/health'
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return 'Only http:// and https:// endpoints can be monitored'
  }
  if (parsed.username || parsed.password) {
    return 'Remove the credentials from the URL before saving'
  }
  const hostname = parsed.hostname.toLowerCase()
  if (BLOCKED_HOSTNAMES.has(hostname) || BLOCKED_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) {
    return 'Blocked: localhost and internal hostnames are not reachable from the probe network'
  }
  if (isPrivateIpv4(hostname) || isPrivateIpv6(hostname)) {
    return 'Blocked: private network addresses are rejected to prevent SSRF'
  }
  return null
}

export const monitorInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Give the monitor a name of at least 2 characters')
    .max(60, 'Keep the name under 60 characters'),
  url: z
    .string()
    .trim()
    .min(1, 'A target URL is required')
    .superRefine((value, ctx) => {
      const error = monitorUrlError(value)
      if (error) ctx.addIssue({ code: 'custom', message: error })
    }),
  type: z.enum(MONITOR_TYPES, { error: 'Pick a monitor type' }),
  intervalSec: z
    .number({ error: 'Interval must be a number of seconds' })
    .int('Use whole seconds for the interval')
    .min(10, 'Minimum interval is 10 seconds')
    .max(3600, 'Maximum interval is 3600 seconds (1 hour)'),
})

export type MonitorInput = z.infer<typeof monitorInputSchema>

export const alertChannelInputSchema = z
  .object({
    type: z.enum(CHANNEL_TYPES, { error: 'Choose webhook or email' }),
    destination: z.string().trim().min(1, 'Destination is required'),
  })
  .superRefine((value, ctx) => {
    if (value.type === 'WEBHOOK') {
      const error = monitorUrlError(value.destination)
      if (error) {
        ctx.addIssue({
          code: 'custom',
          path: ['destination'],
          message: `Webhook rejected: ${error.charAt(0).toLowerCase()}${error.slice(1)}`,
        })
      }
      return
    }
    if (!EMAIL_PATTERN.test(value.destination)) {
      ctx.addIssue({
        code: 'custom',
        path: ['destination'],
        message: 'Enter a valid email address, for example oncall@example.com',
      })
    }
  })

export type AlertChannelInput = z.infer<typeof alertChannelInputSchema>

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .refine((value) => EMAIL_PATTERN.test(value), 'Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Tell us your name so teammates recognise you')
    .max(60, 'Keep your name under 60 characters'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .refine((value) => EMAIL_PATTERN.test(value), 'Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Use at least 8 characters for your password')
    .max(72, 'Passwords can be at most 72 characters'),
})

export type SignInInput = z.infer<typeof signInSchema>
export type SignUpInput = z.infer<typeof signUpSchema>

export const settingsSchema = z.object({
  defaultIntervalSec: z.number().int().min(10, 'Minimum 10 seconds').max(3600, 'Maximum 1 hour'),
  failureThreshold: z.number().int().min(1, 'At least 1 failure').max(10, 'Maximum 10 failures'),
  timeoutMs: z.number().int().min(500, 'Minimum 500ms').max(30_000, 'Maximum 30000ms'),
  notifyEmail: z.boolean(),
  notifyOnRecovery: z.boolean(),
})

export type SettingsInput = z.infer<typeof settingsSchema>

/** Collapses zod issues into one message per form field. */
export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const grouped = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>
  const result: Record<string, string> = {}
  for (const [field, messages] of Object.entries(grouped)) {
    if (messages && messages.length > 0) result[field] = messages[0]
  }
  return result
}

export const TYPE_HINTS: Record<MonitorType, { label: string; hint: string; placeholder: string }> = {
  HTTP: {
    label: 'HTTP',
    hint: 'Page loads, redirects and TLS handshakes. Any 2xx response counts as up.',
    placeholder: 'https://example.com',
  },
  API: {
    label: 'API',
    hint: 'JSON endpoints. Accepts GET, POST or HEAD, with optional auth headers.',
    placeholder: 'https://api.example.com/v1/health',
  },
  PING: {
    label: 'PING',
    hint: 'Lightweight reachability probe. Cheapest way to watch an edge host.',
    placeholder: 'https://edge.example.com/ping',
  },
}
