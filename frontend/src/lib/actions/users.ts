"use server"

import {
  createUser,
  removeUserPhoto,
  updateUser,
  uploadUserPhoto,
  type NewUserInput,
  type UserPatch,
} from "@/lib/services/users"
import { actionFailure, type ActionResult } from "@/lib/actions/result"
import type { User } from "@/lib/types"

/**
 * Pontes da tela Usuários para o servidor (issue 058). Não gravam nada:
 * repassam para POST /users e PATCH /users/:id. Quem pode e quem não pode é
 * o servidor que decide.
 */
export async function addUser(input: NewUserInput): Promise<ActionResult<User>> {
  try {
    return { ok: true, data: await createUser(input) }
  } catch (cause) {
    return actionFailure(cause)
  }
}

export async function saveUser(id: string, patch: UserPatch): Promise<ActionResult<User>> {
  try {
    return { ok: true, data: await updateUser(id, patch) }
  } catch (cause) {
    return actionFailure(cause)
  }
}

/** Foto da pessoa (issue 078, item 71), como a do produto */
export async function sendUserPhoto(
  userId: string,
  form: FormData,
): Promise<ActionResult<{ avatarUrl: string | null }>> {
  const file = form.get("foto")
  if (!(file instanceof File)) return { ok: false, message: "Escolha a foto da pessoa.", code: null }
  try {
    return { ok: true, data: await uploadUserPhoto(userId, file) }
  } catch (cause) {
    return actionFailure(cause)
  }
}

export async function deleteUserPhoto(userId: string): Promise<ActionResult<null>> {
  try {
    await removeUserPhoto(userId)
    return { ok: true, data: null }
  } catch (cause) {
    return actionFailure(cause)
  }
}
