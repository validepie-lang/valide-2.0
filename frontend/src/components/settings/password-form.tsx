"use client"

import { useRef, useState } from "react"
import { KeyRound } from "lucide-react"
import { SettingsSection } from "@/components/layout/settings-section"
import { SectionActions } from "@/components/settings/section-actions"
import { SettingRow, SettingRows } from "@/components/settings/setting-row"
import { PasswordInput } from "@/components/ui/password-input"
import { FormFailure, focusFirstError } from "@/components/ui/form-status"
import { UnsavedGuard, markSaved } from "@/components/ui/unsaved-guard"
import { changePassword } from "@/lib/actions/settings"
import { UNREACHABLE } from "@/lib/actions/result"
import { validatePasswordChange, type PasswordDraft, type PasswordErrors } from "@/lib/utils/settings-draft"

const EMPTY: PasswordDraft = { current: "", next: "", repeat: "" }
const IDS = { current: "senha-atual", next: "senha-nova", repeat: "senha-repete" }
const LABEL: Record<keyof PasswordDraft, string> = {
  current: "Senha atual",
  next: "Nova senha",
  repeat: "Repita a nova senha",
}

/**
 * Trocar a própria senha (issues 059 e 086), em `POST /auth/password`. Senha
 * atual errada (`422 WRONG_PASSWORD`) vai para o campo dela. Trocou, os três
 * campos esvaziam: senha não fica à vista depois de usada.
 *
 * "Sair dos outros aparelhos" (item 113) era uma caixa marcada. Desde a
 * auditoria de 28/11/2026 deixou de ser escolha: o servidor encerra as outras
 * sessões sempre (quem troca a senha costuma trocar porque alguém pode saber a
 * antiga), e a tela só informa.
 */
export function PasswordSection() {
  const box = useRef<HTMLFormElement>(null)
  const [draft, setDraft] = useState(EMPTY)
  const [errors, setErrors] = useState<PasswordErrors>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const dirty = Object.values(draft).some(Boolean)

  async function save() {
    if (saving) return
    const invalid = validatePasswordChange(draft)
    setErrors(invalid)
    setFailure(null)
    setSaved(null)
    if (Object.keys(invalid).length > 0) return focusFirstError(IDS, invalid)

    setSaving(true)
    const result = await changePassword({
      currentPassword: draft.current,
      newPassword: draft.next,
      signOutOthers: true,
    }).catch(() => UNREACHABLE)
    setSaving(false)
    if (!result.ok) {
      if (result.code === "WRONG_PASSWORD") {
        setErrors({ current: result.message })
        document.getElementById(IDS.current)?.focus()
      } else {
        setFailure(result.message)
      }
      return
    }
    setDraft(EMPTY)
    setSaved("Senha trocada. Os outros aparelhos vão pedir a senha nova.")
    markSaved(box.current)
  }

  return (
    <SettingsSection
      title="Senha"
      description="Troque quando quiser. Ao menos 8 caracteres."
      actions={
        <SectionActions
          formId="perfil-senha"
          dirty={dirty}
          saving={saving}
          saved={saved}
          saveLabel="Trocar senha"
          icon={KeyRound}
          onCancel={() => {
            setDraft(EMPTY)
            setErrors({})
            setFailure(null)
            markSaved(box.current)
          }}
        />
      }
    >
      <UnsavedGuard>
        <form
          id="perfil-senha"
          ref={box}
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          <SettingRows>
            {(Object.keys(IDS) as (keyof PasswordDraft)[]).map((key) => (
              <SettingRow key={key} label={LABEL[key]} htmlFor={IDS[key]} error={errors[key]}>
                <div className="sm:max-w-sm">
                  <PasswordInput
                    id={IDS[key]}
                    value={draft[key]}
                    onChange={(e) => {
                      setDraft((current) => ({ ...current, [key]: e.target.value }))
                      setErrors((current) => ({ ...current, [key]: undefined }))
                      setSaved(null)
                    }}
                    invalid={Boolean(errors[key])}
                    aria-describedby={errors[key] ? `${IDS[key]}-mensagem` : undefined}
                    readOnly={saving}
                    autoComplete={key === "current" ? "current-password" : "new-password"}
                  />
                </div>
              </SettingRow>
            ))}
          </SettingRows>
        </form>
      </UnsavedGuard>
      {/* Fora do aviso de sair sem salvar: marcar a caixa sem senha nova não é alteração pendente */}
      <SettingRows className="mt-5 border-t border-line pt-5">
        <SettingRow label="Outros aparelhos" description="Computadores e celulares onde você já entrou.">
          {/* Não é escolha: o servidor encerra as outras sessões sempre que a senha muda (auditoria de 28/11/2026) */}
          <p className="text-body text-fg lg:pt-2.5">
            Ao trocar a senha, os outros aparelhos saem da conta e pedem a senha nova.
            <span className="mt-0.5 block text-label text-fg-muted">Este aqui continua conectado.</span>
          </p>
        </SettingRow>
      </SettingRows>
      {failure ? <FormFailure message={failure} className="mt-5" /> : null}
    </SettingsSection>
  )
}
