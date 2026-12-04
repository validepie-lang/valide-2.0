import { LIDE_SUGGESTIONS } from "@/lib/utils/lide-intents"
import type { LideAnswer } from "@/lib/types"

/**
 * A conversa do Lide (issue 082): as mensagens e onde elas ficam. Mora na
 * aba do navegador (sessionStorage), e some quando a aba fecha. Pode faltar,
 * em janela anônima ou com os dados do site bloqueados: aí começa do zero.
 */

export type Message = { id: string; from: "lide" | "me"; at: string; text: string; answer?: LideAnswer }

const KEY = "valide-lide"
let count = 0

export function message(from: Message["from"], text: string, answer?: LideAnswer): Message {
  count += 1
  return { id: `${from}-${Date.now()}-${count}`, from, at: new Date().toISOString(), text, answer }
}

export function greeting(firstName: string): Message {
  return message(
    "lide",
    `Oi, ${firstName}! Sou o Lide. Pergunte sobre o seu estoque: o que vence, quanto está em risco, por quanto vender ou peça um relatório.`,
    { text: "", blocks: [], suggestions: LIDE_SUGGESTIONS },
  )
}

export function failed(question: string): Message {
  return message("lide", "Não consegui olhar o estoque agora. Tente de novo em instantes.", {
    text: "",
    blocks: [],
    suggestions: [question],
  })
}

export function loadConversation(firstName: string): Message[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null")
    if (Array.isArray(saved) && saved.length > 0) return saved
  } catch {}
  return [greeting(firstName)]
}

export function saveConversation(messages: Message[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(messages.slice(-30)))
  } catch {}
}
