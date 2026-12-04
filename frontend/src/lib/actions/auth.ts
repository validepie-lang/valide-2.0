"use server"

import { requestPasswordReset } from "@/lib/services/password-requests"
import { actionFailure, type ActionResult } from "@/lib/actions/result"

/** "Esqueci a senha" (issue 085): a resposta é a mesma, exista ou não o usuário */
export async function requestPassword(login: string): Promise<ActionResult<null>> {
  try {
    await requestPasswordReset(login)
    return { ok: true, data: null }
  } catch (cause) {
    return actionFailure(cause)
  }
}
