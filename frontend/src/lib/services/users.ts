import { apiDelete, apiPatch, apiPost, apiPostForm } from "@/lib/api/client"
import { isLive } from "@/lib/api/config"
import { ApiError } from "@/lib/api/errors"
import { CURRENT_USER, TEAM } from "@/lib/mocks/session"
import { photoFileError } from "@/lib/utils/product-extras"
import { clearPasswordRequest } from "@/lib/services/password-requests"
import type { User, UserRole } from "@/lib/types"

/**
 * Adicionar, editar e bloquear pessoa (B24, usuários; recusas na v14,
 * proposta). A leitura (`getUsers`) continua em `session.ts`.
 *
 * Sem a área ligada, confere o que o servidor conferiria (usuário repetido,
 * mudar o próprio cargo, bloquear a si mesmo) e responde como ele, mas não
 * guarda. A senha só passa adiante: o front nunca a guarda nem a mostra.
 */

/** `phone`: só dígitos com DDD, ou null (v32, issue 078) */
export type NewUserInput = {
  name: string
  login: string
  password: string
  role: UserRole
  phone: string | null
}
export type UserPatch = {
  name?: string
  role?: UserRole
  active?: boolean
  password?: string
  phone?: string | null
}

function findUser(id: string): User {
  const user = TEAM.find((u) => u.id === id)
  if (!user) {
    throw new ApiError(
      "notFound",
      404,
      "Esta pessoa não está mais na lista. Recarregue a página.",
      "USER_NOT_FOUND",
    )
  }
  return user
}

/** POST /users */
export async function createUser(input: NewUserInput): Promise<User> {
  if (isLive("auth")) return apiPost<User>("/users", input)
  if (TEAM.some((u) => u.login.toLowerCase() === input.login.toLowerCase())) {
    throw new ApiError("conflict", 409, `O usuário ${input.login} já existe. Escolha outro.`, "LOGIN_TAKEN")
  }
  return {
    id: `pessoa-simulada-${Date.now()}`,
    name: input.name,
    login: input.login,
    role: input.role,
    active: true,
    avatarUrl: null,
    phone: input.phone,
  }
}

/** PATCH /users/:id: ninguém muda o próprio cargo nem se bloqueia (403) */
export async function updateUser(id: string, patch: UserPatch): Promise<User> {
  if (isLive("auth")) return apiPatch<User>(`/users/${encodeURIComponent(id)}`, patch)
  // Pessoa adicionada nesta sessão do simulado: não está na lista de demonstração
  const user: User = id.startsWith("pessoa-simulada-")
    ? {
        id,
        name: patch.name ?? "",
        login: "",
        role: patch.role ?? "clerk",
        active: true,
        avatarUrl: null,
        phone: null,
      }
    : findUser(id)
  if (id === CURRENT_USER.id && ((patch.role && patch.role !== user.role) || patch.active === false)) {
    throw new ApiError(
      "forbidden",
      403,
      "Você não pode mudar o próprio cargo nem bloquear o próprio acesso. Peça a outro administrador.",
      "FORBIDDEN",
    )
  }
  // Senha nova atende o "Esqueci a senha" (issue 085): o pedido acaba
  if (patch.password) await clearPasswordRequest(user.login)
  // A senha não volta na resposta
  return {
    ...user,
    passwordRequestedAt: patch.password ? null : (user.passwordRequestedAt ?? null),
    name: patch.name ?? user.name,
    role: patch.role ?? user.role,
    active: patch.active ?? user.active,
    phone: patch.phone === undefined ? user.phone : patch.phone,
  }
}

/**
 * POST /users/:id/photo, multipart, campo `foto` (v32, issue 078, item 71):
 * o mesmo caminho da foto do produto. Devolve o endereço guardado; o simulado
 * não guarda e devolve null (a tela mostra o arquivo que já está no navegador).
 */
export async function uploadUserPhoto(id: string, file: File): Promise<{ avatarUrl: string | null }> {
  if (isLive("auth")) {
    const form = new FormData()
    form.set("foto", file)
    return apiPostForm<{ avatarUrl: string }>(`/users/${encodeURIComponent(id)}/photo`, form)
  }
  const error = photoFileError(file)
  if (error) throw new ApiError("invalid", 422, error, "PHOTO_NOT_ACCEPTED")
  if (!id.startsWith("pessoa-simulada-")) findUser(id)
  return { avatarUrl: null }
}

/** DELETE /users/:id/photo */
export async function removeUserPhoto(id: string): Promise<void> {
  if (isLive("auth")) return apiDelete(`/users/${encodeURIComponent(id)}/photo`)
  if (!id.startsWith("pessoa-simulada-")) findUser(id)
}
