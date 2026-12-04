"use client"

import { Field, Input, Select } from "@/components/ui/field"
import { UserLoginField, UserPasswordField } from "@/components/users/user-credential-fields"
import { ROLE_LABEL, type User, type UserRole } from "@/lib/types"
import { formatPhone } from "@/lib/utils/user-contact"
import { ROLE_HINT, ROLE_ORDER, type UserDraft, type UserDraftErrors } from "@/lib/utils/user-draft"

/**
 * Os campos da janela de pessoa: nome, usuário, senha, telefone (issue 078,
 * item 72) e cargo. Lidos por `name` no envio; saíram de `user-form-dialog`
 * quando ela passou de 200 linhas.
 */
export function UserFormFields({
  user,
  isSelf,
  errors,
  saving,
  role,
  onRole,
  onEdit,
}: {
  user?: User
  isSelf: boolean
  errors: UserDraftErrors
  saving: boolean
  role: UserRole
  onRole: (role: UserRole) => void
  /** o campo mudou: o erro dele sai */
  onEdit: (key: keyof UserDraft) => void
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Nome" htmlFor="pessoa-nome" error={errors.name} className="sm:col-span-2">
        <Input
          id="pessoa-nome"
          name="name"
          defaultValue={user?.name}
          invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "pessoa-nome-mensagem" : undefined}
          readOnly={saving}
          maxLength={120}
          autoComplete="off"
          onChange={() => onEdit("name")}
          data-autofocus
        />
      </Field>

      <UserLoginField
        login={user?.login}
        error={errors.login}
        readOnly={saving}
        onChange={() => onEdit("login")}
      />

      <UserPasswordField
        isSelf={isSelf}
        editing={Boolean(user)}
        error={errors.password}
        readOnly={saving}
        onChange={() => onEdit("password")}
      />

      {/* Item 72: só o telefone, e só para mandar o acesso (LGPD, art. 6º, III) */}
      <Field
        label="Telefone (opcional)"
        htmlFor="pessoa-telefone"
        error={errors.phone}
        hint="Com DDD. Serve só para mandar o acesso pelo WhatsApp."
        className="sm:col-span-2"
      >
        <Input
          id="pessoa-telefone"
          name="phone"
          type="tel"
          inputMode="tel"
          defaultValue={user?.phone ? formatPhone(user.phone) : undefined}
          invalid={Boolean(errors.phone)}
          aria-describedby="pessoa-telefone-mensagem"
          readOnly={saving}
          maxLength={20}
          autoComplete="off"
          placeholder="Ex.: (71) 99123-4456"
          onChange={() => onEdit("phone")}
        />
      </Field>

      <Field
        label="Cargo"
        htmlFor="pessoa-cargo"
        hint={isSelf ? "Você não pode mudar o próprio cargo." : ROLE_HINT[role]}
        className="sm:col-span-2"
      >
        <Select
          id="pessoa-cargo"
          value={role}
          disabled={isSelf || saving}
          onChange={(e) => onRole(e.target.value as UserRole)}
        >
          {ROLE_ORDER.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  )
}
