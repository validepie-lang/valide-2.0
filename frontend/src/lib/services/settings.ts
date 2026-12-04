import { apiDelete, apiPatch, apiPost, apiPostForm, apiPut } from "@/lib/api/client"
import { isLive } from "@/lib/api/config"
import { ApiError } from "@/lib/api/errors"
import { writeDemoImage } from "@/lib/services/demo-images"
import { photoFileError } from "@/lib/utils/product-extras"
import { CURRENT_COMPANY, CURRENT_USER } from "@/lib/mocks/session"
import type { CompanyPatch } from "@/lib/utils/settings-draft"
import type { Company, NotificationPreferences, User } from "@/lib/types"

/**
 * O que cada pessoa e a farmácia ajustam em Configurações (issue 059).
 *
 * Sem a área ligada, responde como o servidor, mas não guarda. A senha só
 * passa adiante: o front não a guarda nem a mostra.
 */

/** PATCH /users/me (v21, proposto): o próprio nome, para qualquer cargo */
export async function updateMyName(name: string): Promise<User> {
  if (isLive("auth")) return apiPatch<User>("/users/me", { name })
  return { ...CURRENT_USER, name }
}

/**
 * POST /auth/password (ponto aberto 10): a própria senha, com a atual.
 * Senha atual errada: `422 WRONG_PASSWORD` (v21, proposto). O simulado não
 * tem senha para conferir e aceita.
 */
export async function changeMyPassword(input: {
  currentPassword: string
  newPassword: string
  /** v39 (issue 086, item 113): o servidor encerra as outras sessões da pessoa */
  signOutOthers: boolean
}): Promise<void> {
  if (isLive("auth")) return apiPost<void>("/auth/password", input)
}

/** PATCH /companies/current: só quem administra (o servidor recusa o resto com 403) */
export async function updateCompany(patch: CompanyPatch): Promise<Company> {
  if (isLive("auth")) return apiPatch<Company>("/companies/current", patch)
  return { ...CURRENT_COMPANY, ...patch, address: { ...CURRENT_COMPANY.address, ...patch.address } }
}

/** PUT /users/me/notification-preferences (v16) */
export async function updateNotificationPreferences(
  preferences: NotificationPreferences,
): Promise<NotificationPreferences> {
  if (isLive("notifications")) {
    return apiPut<NotificationPreferences>("/users/me/notification-preferences", preferences)
  }
  return preferences
}

/**
 * A foto da pessoa e o logotipo da farmácia (issue 086, item 28), no mesmo
 * jeito da foto em Pessoas (078): o arquivo inteiro vai para o servidor. Na
 * demonstração, fica a miniatura feita no navegador (`demo-images.ts`).
 */
async function sendImage(
  path: string,
  field: string,
  file: File,
  demo: { kind: "photo" | "logo"; thumbnail: string | null },
): Promise<string | null> {
  if (isLive("auth")) {
    const form = new FormData()
    form.set(field, file)
    const result = await apiPostForm<{ avatarUrl?: string; logoUrl?: string }>(path, form)
    return result.avatarUrl ?? result.logoUrl ?? null
  }
  const error = photoFileError(file)
  if (error) throw new ApiError("invalid", 422, error, "PHOTO_NOT_ACCEPTED")
  return writeDemoImage(demo.kind, demo.thumbnail)
}

/** POST /users/me/photo (v39), multipart, campo `foto` */
export async function uploadMyPhoto(
  file: File,
  thumbnail: string | null,
): Promise<{ avatarUrl: string | null }> {
  return { avatarUrl: await sendImage("/users/me/photo", "foto", file, { kind: "photo", thumbnail }) }
}

/** DELETE /users/me/photo (v39) */
export async function removeMyPhoto(): Promise<void> {
  if (isLive("auth")) return apiDelete("/users/me/photo")
  await writeDemoImage("photo", null)
}

/** POST /companies/current/logo (v39), multipart, campo `logo`. Só quem administra (403 para o resto) */
export async function uploadCompanyLogo(
  file: File,
  thumbnail: string | null,
): Promise<{ logoUrl: string | null }> {
  return { logoUrl: await sendImage("/companies/current/logo", "logo", file, { kind: "logo", thumbnail }) }
}

/** DELETE /companies/current/logo (v39) */
export async function removeCompanyLogo(): Promise<void> {
  if (isLive("auth")) return apiDelete("/companies/current/logo")
  await writeDemoImage("logo", null)
}
