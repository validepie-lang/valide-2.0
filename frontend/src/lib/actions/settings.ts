"use server"

import {
  changeMyPassword,
  removeCompanyLogo,
  removeMyPhoto,
  updateCompany,
  updateMyName,
  updateNotificationPreferences,
  uploadCompanyLogo,
  uploadMyPhoto,
} from "@/lib/services/settings"
import { actionFailure, type ActionResult } from "@/lib/actions/result"
import type { CompanyPatch } from "@/lib/utils/settings-draft"
import type { Company, NotificationPreferences, User } from "@/lib/types"

/**
 * Pontes de Configurações para o servidor (issue 059). Não gravam nada: a
 * pessoa vem da sessão no servidor do Pedro, nunca de um id mandado daqui.
 */
export async function saveMyName(name: string): Promise<ActionResult<User>> {
  try {
    return { ok: true, data: await updateMyName(name) }
  } catch (cause) {
    return actionFailure(cause)
  }
}

export async function changePassword(input: {
  currentPassword: string
  newPassword: string
  signOutOthers: boolean
}): Promise<ActionResult<null>> {
  try {
    await changeMyPassword(input)
    return { ok: true, data: null }
  } catch (cause) {
    return actionFailure(cause)
  }
}

export async function saveCompany(patch: CompanyPatch): Promise<ActionResult<Company>> {
  try {
    return { ok: true, data: await updateCompany(patch) }
  } catch (cause) {
    return actionFailure(cause)
  }
}

export async function saveNotificationPreferences(
  preferences: NotificationPreferences,
): Promise<ActionResult<NotificationPreferences>> {
  try {
    return { ok: true, data: await updateNotificationPreferences(preferences) }
  } catch (cause) {
    return actionFailure(cause)
  }
}

/** A imagem do formulário: `arquivo` e, na demonstração, a `miniatura` feita no navegador */
function readImage(form: FormData): { file: File; thumbnail: string | null } | null {
  const file = form.get("arquivo")
  const thumbnail = form.get("miniatura")
  if (!(file instanceof File)) return null
  return { file, thumbnail: typeof thumbnail === "string" ? thumbnail : null }
}

export async function sendMyPhoto(form: FormData): Promise<ActionResult<string | null>> {
  const image = readImage(form)
  if (!image) return { ok: false, message: "Escolha a sua foto.", code: null }
  try {
    return { ok: true, data: (await uploadMyPhoto(image.file, image.thumbnail)).avatarUrl }
  } catch (cause) {
    return actionFailure(cause)
  }
}

export async function deleteMyPhoto(): Promise<ActionResult<null>> {
  try {
    await removeMyPhoto()
    return { ok: true, data: null }
  } catch (cause) {
    return actionFailure(cause)
  }
}

export async function sendCompanyLogo(form: FormData): Promise<ActionResult<string | null>> {
  const image = readImage(form)
  if (!image) return { ok: false, message: "Escolha o logotipo da farmácia.", code: null }
  try {
    return { ok: true, data: (await uploadCompanyLogo(image.file, image.thumbnail)).logoUrl }
  } catch (cause) {
    return actionFailure(cause)
  }
}

export async function deleteCompanyLogo(): Promise<ActionResult<null>> {
  try {
    await removeCompanyLogo()
    return { ok: true, data: null }
  } catch (cause) {
    return actionFailure(cause)
  }
}
