'use server'

import { revalidatePath } from 'next/cache'
import type { ActionResult } from '@/lib/action-result'
import { requireUser } from '@/lib/auth'
import { updateSettings } from '@/lib/store'
import { fieldErrorsFrom, settingsSchema } from '@/lib/validation'

export async function updateSettingsAction(input: unknown): Promise<ActionResult> {
  try {
    await requireUser()
    const parsed = settingsSchema.safeParse(input)
    if (!parsed.success) {
      return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error), message: 'Check the highlighted fields' }
    }
    updateSettings(parsed.data)
    revalidatePath('/console/settings')
    revalidatePath('/console')
    revalidatePath('/')
    return { ok: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Something went wrong, please try again'
    return { ok: false, message: message === 'Unauthorized' ? 'Your session expired. Sign in again.' : message }
  }
}
