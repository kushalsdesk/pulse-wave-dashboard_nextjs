'use server'

import { redirect } from 'next/navigation'
import type { ActionResult } from '@/lib/action-result'
import { createSession, destroySession, registerUser, verifyCredentials } from '@/lib/auth'
import { fieldErrorsFrom, signInSchema, signUpSchema } from '@/lib/validation'

export async function signInAction(input: unknown): Promise<ActionResult> {
  const parsed = signInSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error), message: 'Check the highlighted fields' }
  }
  const user = verifyCredentials(parsed.data)
  if (!user) {
    return { ok: false, message: 'That email and password combination does not match an account' }
  }
  await createSession(user.id)
  return { ok: true }
}

export async function signUpAction(input: unknown): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error), message: 'Check the highlighted fields' }
  }
  const result = registerUser(parsed.data)
  if ('error' in result) {
    return { ok: false, fieldErrors: { email: result.error }, message: result.error }
  }
  await createSession(result.user.id)
  return { ok: true }
}

export async function signOutAction(): Promise<void> {
  await destroySession()
  redirect('/login')
}
