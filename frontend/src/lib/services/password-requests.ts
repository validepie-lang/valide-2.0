import { apiPost } from "@/lib/api/client"
import { isLive } from "@/lib/api/config"
import { readJournal, record, unrecord } from "@/lib/services/demo-store"
import { TEAM } from "@/lib/mocks/session"
import type { User } from "@/lib/types"

/**
 * "Esqueci a senha" (issue 085, contrato v38, proposto). O banco não guarda
 * e-mail de usuário (v6), então a senha nova vem de quem administra a conta:
 * o pedido vira aviso para os administradores e marca a pessoa em Pessoas,
 * onde a senha nova é criada e passada pelo WhatsApp (issue 078).
 *
 * A resposta é sempre a mesma, exista ou não o usuário: dizer "não existe"
 * mostraria a quem tenta quais usuários estão cadastrados. Pessoa bloqueada
 * não gera aviso.
 */

const requestId = (login: string) => `pwreq-${login.toLowerCase()}`

/** POST /auth/password-requests (v38). Sem a área ligada, o pedido fica no registro da demonstração */
export async function requestPasswordReset(login: string): Promise<void> {
  const typed = login.trim()
  if (isLive("auth")) {
    await apiPost("/auth/password-requests", { login: typed })
    return
  }
  const user = TEAM.find((u) => u.active && u.login.toLowerCase() === typed.toLowerCase())
  if (!user) return
  // Pedir de novo troca a hora do pedido, sem repetir o aviso
  await unrecord(requestId(user.login))
  await record({ t: "pwreq", at: new Date().toISOString(), id: requestId(user.login), login: user.login })
}

/** As pessoas com pedido em aberto, com a hora do pedido (só no simulado: na API vem no `User`) */
export async function demoPasswordRequests(): Promise<{ user: User; at: string }[]> {
  const journal = await readJournal()
  return journal.flatMap((entry) => {
    if (entry.t !== "pwreq") return []
    const user = TEAM.find((u) => u.login === entry.login)
    return user ? [{ user, at: entry.at }] : []
  })
}

/** Senha nova gravada em Pessoas: o pedido acabou */
export async function clearPasswordRequest(login: string): Promise<void> {
  if (!isLive("auth")) await unrecord(requestId(login))
}
