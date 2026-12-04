import { cache } from "react"
import { apiGet } from "@/lib/api/client"
import { isLive } from "@/lib/api/config"
import { CURRENT_COMPANY, CURRENT_USER, TEAM } from "@/lib/mocks/session"
import { readDemoImages } from "@/lib/services/demo-images"
import { demoPasswordRequests } from "@/lib/services/password-requests"
import type { Company, User } from "@/lib/types"

/**
 * GET /auth/me
 *
 * Enquanto `auth` não estiver ligada, devolve uma sessão de demonstração. Não há
 * token, não há verificação e isso não protege nada. A autenticação real é do
 * Pedro, B24. Ver CLAUDE.md seção 3.
 *
 * Memoizada por requisição (`cache` do React): o cabeçalho (`AppShell`) e a
 * própria tela pedem a sessão na MESMA renderização, e sem isto eram duas idas
 * ao backend por navegação. Com o `cache`, a segunda chamada reaproveita a
 * primeira — uma ida a menos em quase toda tela da área logada.
 */
export const getSession = cache(async (): Promise<{ user: User; company: Company }> => {
  if (isLive("auth")) {
    return apiGet<{ user: User; company: Company }>("/auth/me")
  }
  // A foto e o logotipo enviados na demonstração (issue 086); na API vêm no próprio `User` e `Company`
  const images = await readDemoImages()
  return {
    user: { ...CURRENT_USER, avatarUrl: images.photo ?? CURRENT_USER.avatarUrl },
    company: { ...CURRENT_COMPANY, logoUrl: images.logo ?? CURRENT_COMPANY.logoUrl },
  }
})

/** GET /users */
export async function getUsers(): Promise<User[]> {
  if (isLive("auth")) {
    const { data } = await apiGet<{ data: User[] }>("/users")
    return data
  }
  // Quem pediu uma senha nova pelo "Esqueci a senha" (issue 085): na API vem no próprio `User` (v38)
  const [requests, images] = await Promise.all([demoPasswordRequests(), readDemoImages()])
  return TEAM.map((u) => ({
    ...u,
    avatarUrl: u.id === CURRENT_USER.id ? (images.photo ?? u.avatarUrl) : u.avatarUrl,
    passwordRequestedAt: requests.find((r) => r.user.id === u.id)?.at ?? null,
  }))
}
