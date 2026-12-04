"use server"

import { answerLide } from "@/lib/services/lide"
import { actionFailure, type ActionResult } from "@/lib/actions/result"
import type { LideAnswer } from "@/lib/types"

/** A pergunta ao Lide (issue 082). Não grava nada: lê os mesmos dados das telas */
export async function askLide(question: string): Promise<ActionResult<LideAnswer>> {
  try {
    return { ok: true, data: await answerLide(question.slice(0, 300)) }
  } catch (cause) {
    return actionFailure(cause)
  }
}
