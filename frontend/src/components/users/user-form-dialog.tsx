"use client"

import { useState } from "react"
import { Lock, LockOpen, Save, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogActions } from "@/components/ui/dialog"
import { FormFailure, SubmitLabel, focusFirstError } from "@/components/ui/form-status"
import { UserFormFields } from "@/components/users/user-form-fields"
import { UserPhotoField } from "@/components/users/user-photo-field"
import { AccessMessage } from "@/components/users/access-message"
import type { User, UserRole } from "@/lib/types"
import { validateUserDraft, type UserDraft, type UserDraftErrors } from "@/lib/utils/user-draft"

/**
 * Adicionar e editar pessoa (issue 040), na janela do "Add Company" do Ventor
 * (Behance): campos em duas colunas, cargo em seleção, ações embaixo.
 *
 * Na edição o usuário de acesso fica só para leitura (o PATCH /users/:id não o
 * muda) e a senha é opcional: é o caminho de quem esqueceu a senha.
 *
 * Desde a issue 058 grava: `onSave` envia e devolve a recusa, se houver.
 * Usuário repetido (`409 LOGIN_TAKEN`) vai para o campo; o resto, acima dos
 * botões, com o que foi digitado mantido.
 *
 * Desde a issue 078: foto na edição, telefone opcional e, depois de salvar
 * com senha (pessoa nova ou senha nova), a mensagem de acesso pronta no lugar
 * do formulário, para passar à pessoa.
 */

export type SaveOutcome = { ok: true } | { ok: false; message: string; code: string | null }

const FIELD_IDS = {
  name: "pessoa-nome",
  login: "pessoa-login",
  password: "pessoa-senha",
  role: "pessoa-cargo",
  phone: "pessoa-telefone",
}
export function UserFormDialog({
  open,
  user,
  isSelf,
  takenLogins,
  company,
  onClose,
  onSave,
  onToggleAccess,
  onPhoto,
}: {
  open: boolean
  /** ausente: adicionar */
  user?: User
  isSelf: boolean
  takenLogins: string[]
  /** nome da farmácia, para a mensagem de acesso */
  company: string
  onClose: () => void
  onSave: (draft: UserDraft) => Promise<SaveOutcome>
  onToggleAccess: (user: User) => void
  onPhoto: (user: User, url: string | null) => void
}) {
  const [errors, setErrors] = useState<UserDraftErrors>({})
  const [role, setRole] = useState<UserRole>(user?.role ?? "clerk")
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  // Salvou com senha: a janela passa a mostrar a mensagem de acesso
  const [shared, setShared] = useState<UserDraft | null>(null)
  const editing = Boolean(user)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const data = new FormData(event.currentTarget)
    const draft: UserDraft = {
      name: String(data.get("name") ?? "").trim(),
      login: user?.login ?? String(data.get("login") ?? "").trim(),
      password: String(data.get("password") ?? ""),
      role,
      phone: String(data.get("phone") ?? "").trim(),
    }
    const next = validateUserDraft(draft, { editing, takenLogins })
    setErrors(next)
    setFailure(null)
    if (Object.keys(next).length > 0) return focusFirstError(FIELD_IDS, next)

    setSaving(true)
    const result = await onSave(draft)
    setSaving(false)
    if (result.ok) {
      if (draft.password) setShared(draft)
      return
    }
    if (result.code === "LOGIN_TAKEN") {
      setErrors({ login: result.message })
      document.getElementById(FIELD_IDS.login)?.focus()
    } else {
      setFailure(result.message)
    }
  }

  const clear = (key: keyof UserDraft) => () => setErrors((e) => ({ ...e, [key]: undefined }))

  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="max-w-xl"
      title={
        shared
          ? `Passe o acesso para ${shared.name.split(" ")[0]}`
          : editing
            ? `Editar ${user?.name}`
            : "Adicionar pessoa"
      }
      description={
        shared
          ? editing
            ? "A senha nova está salva. Mande a mensagem para a pessoa entrar."
            : `${shared.name} já está na lista. Mande a mensagem para a pessoa entrar.`
          : isSelf
            ? "Seus dados de acesso."
            : editing
              ? "O que a pessoa já registrou continua no histórico com o nome dela."
              : "Ela entra com o usuário e a senha que você definir aqui. Depois, a mensagem para ela fica pronta."
      }
    >
      {shared ? (
        <AccessMessage
          name={shared.name}
          login={shared.login}
          password={shared.password}
          phone={shared.phone}
          company={company}
          isNew={!editing}
          onDone={onClose}
        />
      ) : (
        <form onSubmit={(event) => void submit(event)} noValidate className="mt-5">
          {user ? (
            <div className="mb-5">
              <UserPhotoField
                userId={user.id}
                name={user.name}
                avatarUrl={user.avatarUrl}
                onChange={(url) => onPhoto(user, url)}
              />
            </div>
          ) : null}
          <UserFormFields
            user={user}
            isSelf={isSelf}
            errors={errors}
            saving={saving}
            role={role}
            onRole={setRole}
            onEdit={(key) => clear(key)()}
          />

          {failure ? <FormFailure message={failure} className="mt-5" /> : null}
          <DialogActions>
            {/* Bloquear fica à esquerda, longe de "Salvar", e nunca para a própria pessoa */}
            {user && !isSelf ? (
              <Button variant="ghost" className="sm:mr-auto" onClick={() => onToggleAccess(user)}>
                {user.active ? (
                  <Lock className="size-4" aria-hidden />
                ) : (
                  <LockOpen className="size-4" aria-hidden />
                )}
                {user.active ? "Bloquear acesso" : "Liberar acesso"}
              </Button>
            ) : null}
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" aria-busy={saving}>
              <SubmitLabel saving={saving} icon={editing ? Save : UserPlus}>
                {editing ? "Salvar alterações" : "Adicionar pessoa"}
              </SubmitLabel>
            </Button>
          </DialogActions>
        </form>
      )}
    </Dialog>
  )
}
