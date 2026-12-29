import 'server-only'
import { cookies } from 'next/headers'
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { DEMO_ACCOUNT, type User } from './mock-data'
import type { SignInInput, SignUpInput } from './validation'

interface Account extends User {
  salt: string
  passwordHash: string
}

interface AuthState {
  accounts: Map<string, Account>
  accountsById: Map<string, Account>
  secret: string
}

const SESSION_COOKIE = 'pw_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7

const globalAuth = globalThis as unknown as { __pulsewaveAuth?: AuthState }

function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString('hex')
}

function getAuthState(): AuthState {
  if (!globalAuth.__pulsewaveAuth) {
    const accounts = new Map<string, Account>()
    const accountsById = new Map<string, Account>()
    const salt = randomBytes(16).toString('hex')
    const demo: Account = {
      id: 'usr_demo',
      name: DEMO_ACCOUNT.name,
      email: DEMO_ACCOUNT.email,
      role: DEMO_ACCOUNT.role,
      salt,
      passwordHash: hashPassword(DEMO_ACCOUNT.password, salt),
    }
    accounts.set(demo.email.toLowerCase(), demo)
    accountsById.set(demo.id, demo)
    globalAuth.__pulsewaveAuth = { accounts, accountsById, secret: randomBytes(32).toString('hex') }
  }
  return globalAuth.__pulsewaveAuth
}

function publicUser(account: Account): User {
  return { id: account.id, name: account.name, email: account.email, role: account.role }
}

function signToken(userId: string): string {
  const { secret } = getAuthState()
  const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000
  const payload = Buffer.from(`${userId}:${expiresAt}`).toString('base64url')
  const signature = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

function readToken(token: string | undefined): string | null {
  if (!token) return null
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return null
  const { secret } = getAuthState()
  const expected = createHmac('sha256', secret).update(payload).digest('base64url')
  const provided = Buffer.from(signature)
  const compareTo = Buffer.from(expected)
  if (provided.length !== compareTo.length || !timingSafeEqual(provided, compareTo)) return null
  const [userId, expiresAt] = Buffer.from(payload, 'base64url').toString('utf8').split(':')
  if (!userId || !expiresAt || Number(expiresAt) < Date.now()) return null
  return userId
}

export function verifyCredentials(input: SignInInput): User | null {
  const account = getAuthState().accounts.get(input.email.trim().toLowerCase())
  if (!account) return null
  const candidate = Buffer.from(hashPassword(input.password, account.salt), 'hex')
  const stored = Buffer.from(account.passwordHash, 'hex')
  if (candidate.length !== stored.length || !timingSafeEqual(candidate, stored)) return null
  return publicUser(account)
}

export function registerUser(input: SignUpInput): { user: User } | { error: string } {
  const state = getAuthState()
  const email = input.email.trim().toLowerCase()
  if (state.accounts.has(email)) return { error: 'An account with this email already exists' }
  const salt = randomBytes(16).toString('hex')
  const account: Account = {
    id: `usr_${randomBytes(6).toString('hex')}`,
    name: input.name.trim(),
    email,
    role: 'ADMIN',
    salt,
    passwordHash: hashPassword(input.password, salt),
  }
  state.accounts.set(email, account)
  state.accountsById.set(account.id, account)
  return { user: publicUser(account) }
}

export async function createSession(userId: string): Promise<void> {
  const store = await cookies()
  const isProduction = process.env.NODE_ENV === 'production'
  store.set(SESSION_COOKIE, signToken(userId), {
    httpOnly: true,
    // The v0 preview runs the app inside a cross-site iframe, so the session
    // cookie must be SameSite=None + Secure to survive there.
    sameSite: isProduction ? 'lax' : 'none',
    secure: true,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  })
}

export async function destroySession(): Promise<void> {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
}

export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies()
  const userId = readToken(store.get(SESSION_COOKIE)?.value)
  if (!userId) return null
  const account = getAuthState().accountsById.get(userId)
  return account ? publicUser(account) : null
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser()
  if (!user) throw new Error('Unauthorized')
  return user
}
