import { cookies } from "next/headers"

/**
 * Sessão em cookie httpOnly, gravado pelo backend.
 *
 * **Decidido em 16/09/2026.** O token nunca passa pelo JavaScript do navegador.
 * O backend grava o cookie no login, o navegador manda sozinho, e não existe
 * token em `localStorage`, em estado do React nem em variável nenhuma do
 * cliente. Não há o que vazar por XSS.
 *
 * Como toda busca de dado do Valide acontece em Server Component, aqui a gente
 * lê o cookie da requisição que chegou e repassa para a API. `httpOnly` bloqueia
 * o JavaScript do navegador, não o servidor.
 *
 * Ver docs/07-decisions/security-decisions.md, 16/09/2026.
 */
export const SESSION_COOKIE = "valide_session"

/** O cookie de sessão, já no formato do header `Cookie`. */
export async function getSessionCookieHeader(): Promise<string | null> {
  try {
    const store = await cookies()
    const value = store.get(SESSION_COOKIE)?.value
    return value ? `${SESSION_COOKIE}=${value}` : null
  } catch {
    // Fora de um contexto de requisição, por exemplo durante a build estática.
    return null
  }
}

/**
 * Repassa ao navegador o cookie de sessão que a API devolveu.
 *
 * A chamada à API é feita pelo servidor do Next (server action ou Server
 * Component), então o `Set-Cookie` da resposta chegaria só até aqui e morreria.
 * Isso importa na troca de senha: o servidor emite uma sessão nova para quem
 * trocou (as outras caem), e sem repassar o navegador ficava com a sessão
 * antiga, já inválida, e era mandado ao login. Em Server Component não dá para
 * gravar cookie (o Next recusa), e ali também não há sessão nova a repassar.
 */
export async function forwardSessionCookie(response: Response): Promise<void> {
  const header = response.headers.getSetCookie().find((c) => c.startsWith(`${SESSION_COOKIE}=`))
  if (!header) return
  const [pair, ...attributes] = header.split(";").map((part) => part.trim())
  const value = pair.slice(SESSION_COOKIE.length + 1)
  const maxAge = Number(attributes.find((a) => a.toLowerCase().startsWith("max-age="))?.split("=")[1])
  try {
    const store = await cookies()
    if (!value || maxAge === 0) store.delete(SESSION_COOKIE)
    else
      store.set(SESSION_COOKIE, value, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        ...(Number.isFinite(maxAge) ? { maxAge } : {}),
      })
  } catch {
    // Renderizando uma tela o Next não deixa gravar cookie, e nenhuma tela recebe sessão nova
  }
}
