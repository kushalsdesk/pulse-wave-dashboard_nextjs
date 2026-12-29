'use server'

import { revalidatePath } from 'next/cache'
import type { ActionResult } from '@/lib/action-result'
import { requireUser } from '@/lib/auth'
import { addAlertChannel, deleteAlertChannel, setChannelActive } from '@/lib/store'
import { alertChannelInputSchema, fieldErrorsFrom } from '@/lib/validation'

function failure(error: unknown): ActionResult {
  const message = error instanceof Error ? error.message : 'Something went wrong, please try again'
  if (message === 'Unauthorized') return { ok: false, message: 'Your session expired. Sign in again.' }
  return { ok: false, message }
}

function revalidateMonitor(monitorId: string) {
  revalidatePath(`/console/monitors/${monitorId}`)
  revalidatePath('/console/monitors')
}

export async function addChannelAction(monitorId: string, input: unknown): Promise<ActionResult> {
  try {
    await requireUser()
    const parsed = alertChannelInputSchema.safeParse(input)
    if (!parsed.success) {
      const fieldErrors = fieldErrorsFrom(parsed.error)
      return { ok: false, fieldErrors, message: 'Check the highlighted fields' }
    }
    addAlertChannel(monitorId, parsed.data)
    revalidateMonitor(monitorId)
    return { ok: true }
  } catch (error) {
    const result = failure(error)
    if (!result.ok && error instanceof Error && /already routed/.test(error.message)) {
      return { ...result, fieldErrors: { destination: error.message } }
    }
    return result
  }
}

export async function setChannelActiveAction(
  monitorId: string,
  channelId: string,
  isActive: boolean,
): Promise<ActionResult> {
  try {
    await requireUser()
    setChannelActive(channelId, isActive)
    revalidateMonitor(monitorId)
    return { ok: true }
  } catch (error) {
    return failure(error)
  }
}

export async function deleteChannelAction(monitorId: string, channelId: string): Promise<ActionResult> {
  try {
    await requireUser()
    deleteAlertChannel(channelId)
    revalidateMonitor(monitorId)
    return { ok: true }
  } catch (error) {
    return failure(error)
  }
}
