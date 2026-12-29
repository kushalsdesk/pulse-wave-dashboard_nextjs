'use server'

import { revalidatePath } from 'next/cache'
import type { ActionResult } from '@/lib/action-result'
import { requireUser } from '@/lib/auth'
import {
  createMonitor,
  deleteMonitor,
  runMonitorCheck,
  setMonitorPaused,
  updateMonitor,
} from '@/lib/store'
import { fieldErrorsFrom, monitorInputSchema } from '@/lib/validation'

function revalidateAll(monitorId?: string) {
  revalidatePath('/')
  revalidatePath('/console')
  revalidatePath('/console/monitors')
  revalidatePath('/console/incidents')
  if (monitorId) revalidatePath(`/console/monitors/${monitorId}`)
}

function failure(error: unknown): ActionResult {
  const message = error instanceof Error ? error.message : 'Something went wrong, please try again'
  if (message === 'Unauthorized') return { ok: false, message: 'Your session expired. Sign in again.' }
  return { ok: false, message }
}

export async function createMonitorAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    await requireUser()
    const parsed = monitorInputSchema.safeParse(input)
    if (!parsed.success) {
      return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error), message: 'Check the highlighted fields' }
    }
    const monitor = createMonitor(parsed.data)
    revalidateAll(monitor.id)
    return { ok: true, data: { id: monitor.id } }
  } catch (error) {
    return failure(error)
  }
}

export async function updateMonitorAction(id: string, input: unknown): Promise<ActionResult> {
  try {
    await requireUser()
    const parsed = monitorInputSchema.safeParse(input)
    if (!parsed.success) {
      return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error), message: 'Check the highlighted fields' }
    }
    updateMonitor(id, parsed.data)
    revalidateAll(id)
    return { ok: true }
  } catch (error) {
    return failure(error)
  }
}

export async function deleteMonitorAction(id: string): Promise<ActionResult> {
  try {
    await requireUser()
    deleteMonitor(id)
    revalidateAll()
    return { ok: true }
  } catch (error) {
    return failure(error)
  }
}

export async function setMonitorPausedAction(id: string, paused: boolean): Promise<ActionResult> {
  try {
    await requireUser()
    setMonitorPaused(id, paused)
    revalidateAll(id)
    return { ok: true }
  } catch (error) {
    return failure(error)
  }
}

export async function runCheckAction(id: string): Promise<ActionResult<{ isUp: boolean; responseTimeMs: number }>> {
  try {
    await requireUser()
    const monitor = runMonitorCheck(id)
    revalidateAll(id)
    return {
      ok: true,
      data: { isUp: monitor.status === 'UP', responseTimeMs: monitor.responseTimeMs ?? 0 },
    }
  } catch (error) {
    return failure(error)
  }
}
