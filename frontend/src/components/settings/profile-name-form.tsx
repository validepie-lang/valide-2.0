"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { SettingsSection } from "@/components/layout/settings-section"
import { ImageField } from "@/components/settings/image-field"
import { SectionActions } from "@/components/settings/section-actions"
import { RowValue, SettingRow, SettingRows } from "@/components/settings/setting-row"
import { Input } from "@/components/ui/field"
import { FormFailure } from "@/components/ui/form-status"
import { UnsavedGuard, markSaved } from "@/components/ui/unsaved-guard"
import { saveMyName } from "@/lib/actions/settings"
import { UNREACHABLE } from "@/lib/actions/result"

/**
 * Seus dados, em Meu perfil (issues 059 e 086). A foto grava na hora (item
 * 28); o nome grava em `PATCH /users/me` com o Salvar do cabeçalho, que só
 * aparece quando o nome mudou (item 41). Usuário, empresa e cargo são só
 * leitura: quem define é quem administra a conta.
 */
export function ProfileDataSection({
  name: initialName,
  avatarUrl,
  rows,
}: {
  name: string
  avatarUrl: string | null
  rows: { label: string; value: string }[]
}) {
  const router = useRouter()
  const box = useRef<HTMLFormElement>(null)
  const [savedName, setSavedName] = useState(initialName)
  const [name, setName] = useState(initialName)
  const [error, setError] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function save() {
    if (saving) return
    const clean = name.trim().replace(/\s+/g, " ")
    setFailure(null)
    setSaved(null)
    if (!clean) {
      setError("Escreva o seu nome. É o que aparece no histórico.")
      return document.getElementById("perfil-nome")?.focus()
    }
    setSaving(true)
    const result = await saveMyName(clean).catch(() => UNREACHABLE)
    setSaving(false)
    if (!result.ok) return setFailure(result.message)
    setName(result.data.name)
    setSavedName(result.data.name)
    setSaved("Nome salvo.")
    markSaved(box.current)
    router.refresh()
  }

  return (
    <SettingsSection
      title="Seus dados"
      description="O seu nome aparece no histórico quando você registra uma saída."
      actions={
        <SectionActions
          formId="perfil-dados"
          dirty={name !== savedName}
          saving={saving}
          saved={saved}
          onCancel={() => {
            setName(savedName)
            setError(null)
            setFailure(null)
            markSaved(box.current)
          }}
        />
      }
    >
      <SettingRows className="border-b border-line pb-5">
        <SettingRow label="Sua foto" description="Aparece no alto da tela e em Pessoas.">
          <ImageField kind="photo" name={savedName} url={avatarUrl} />
        </SettingRow>
      </SettingRows>
      <UnsavedGuard>
        <form
          id="perfil-dados"
          ref={box}
          noValidate
          className="pt-5"
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          <SettingRows>
            <SettingRow label="Nome completo" htmlFor="perfil-nome" required error={error ?? undefined}>
              <Input
                id="perfil-nome"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setError(null)
                  setSaved(null)
                }}
                invalid={Boolean(error)}
                aria-describedby={error ? "perfil-nome-mensagem" : undefined}
                readOnly={saving}
                maxLength={120}
                autoComplete="name"
              />
            </SettingRow>
            {rows.map((row, i) => (
              <SettingRow
                key={row.label}
                label={row.label}
                description={
                  i === rows.length - 1
                    ? "Usuário e cargo são definidos por quem administra a conta."
                    : undefined
                }
              >
                <RowValue>{row.value}</RowValue>
              </SettingRow>
            ))}
          </SettingRows>
          {failure ? <FormFailure message={failure} className="mt-5" /> : null}
        </form>
      </UnsavedGuard>
    </SettingsSection>
  )
}
