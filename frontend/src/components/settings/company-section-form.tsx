"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { SettingsSection } from "@/components/layout/settings-section"
import { SectionActions } from "@/components/settings/section-actions"
import { SettingRows } from "@/components/settings/setting-row"
import { useSectionForm } from "@/components/settings/use-section-form"
import {
  COMPANY_FIELD_IDS,
  ContactFields,
  IdentityFields,
  PreferenceFields,
  SECTION_KEYS,
  WindowFields,
  readSectionDraft,
  type CompanySection,
} from "@/components/settings/company-fields"
import { FormFailure, focusFirstError } from "@/components/ui/form-status"
import { UnsavedGuard } from "@/components/ui/unsaved-guard"
import { saveCompany } from "@/lib/actions/settings"
import { UNREACHABLE } from "@/lib/actions/result"
import { companyToDraft, validateCompany, type CompanyDraftErrors } from "@/lib/utils/settings-draft"
import type { Company } from "@/lib/types"

const FIELDS = {
  identity: IdentityFields,
  contact: ContactFields,
  window: WindowFields,
  preferences: PreferenceFields,
}

/**
 * Uma seção de Empresa que grava sozinha (issue 086, item 41), com Cancelar e
 * Salvar no cabeçalho, como no My Account Page (Behance). Até a 085 eram as
 * quatro seções num formulário só, com um "Salvar alterações" no fim.
 *
 * Salvar manda o `PATCH /companies/current` com as outras seções como estavam
 * salvas. A página é lida de novo: a janela de a vencer muda a contagem do
 * painel inteiro, e o nome muda no alto.
 */
export function CompanySectionForm({
  section,
  company,
  onSaved,
  title,
  description,
  before,
}: {
  section: CompanySection
  /** o que está salvo, das quatro seções: quem salva uma manda as outras como estão */
  company: Company
  onSaved: (company: Company) => void
  title: string
  description?: string
  /** o que grava na hora, fora do formulário (o logotipo) */
  before?: React.ReactNode
}) {
  const router = useRouter()
  const { ref, dirty, check, cancel, commit } = useSectionForm()
  const [attempted, setAttempted] = useState(false)
  const [errors, setErrors] = useState<CompanyDraftErrors>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const keys = SECTION_KEYS[section]
  const formId = `empresa-${section}`
  const Fields = FIELDS[section]

  /** O rascunho inteiro: esta seção como está nos campos, as outras como estão salvas */
  function validate(form: HTMLFormElement) {
    const result = validateCompany({ ...companyToDraft(company), ...readSectionDraft(form, keys) })
    const mine = Object.fromEntries(
      Object.entries(result.errors).filter(([key]) => (keys as string[]).includes(key)),
    ) as CompanyDraftErrors
    return { errors: mine, input: result.input }
  }

  async function save() {
    const form = ref.current
    if (saving || !form) return
    const { errors: invalid, input } = validate(form)
    setAttempted(true)
    setErrors(invalid)
    setFailure(null)
    setSaved(null)
    if (Object.keys(invalid).length > 0) return focusFirstError(COMPANY_FIELD_IDS, invalid)
    if (!input)
      return setFailure("Uma das outras seções tem um dado que não confere. Confira e tente de novo.")

    setSaving(true)
    const result = await saveCompany(input).catch(() => UNREACHABLE)
    setSaving(false)
    if (!result.ok) return setFailure(result.message)
    onSaved(result.data)
    commit()
    setSaved(`${title}: salvo.`)
    router.refresh()
  }

  return (
    <SettingsSection
      title={title}
      description={description}
      actions={
        <SectionActions
          formId={formId}
          dirty={dirty}
          saving={saving}
          saved={saved}
          onCancel={() => {
            cancel()
            setErrors({})
            setFailure(null)
            setAttempted(false)
          }}
        />
      }
    >
      {before ? <SettingRows className="border-b border-line pb-5">{before}</SettingRows> : null}
      <UnsavedGuard>
        <form
          id={formId}
          ref={ref}
          noValidate
          className={before ? "pt-5" : undefined}
          onInput={() => {
            check()
            setSaved(null)
          }}
          onChange={(event) => {
            check()
            // Depois da primeira tentativa, o erro some assim que o campo fica certo (Primer, Forms)
            if (attempted) setErrors(validate(event.currentTarget).errors)
          }}
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          <SettingRows>
            <Fields company={company} errors={errors} readOnly={saving} />
          </SettingRows>
          {failure ? <FormFailure message={failure} className="mt-5" /> : null}
        </form>
      </UnsavedGuard>
    </SettingsSection>
  )
}

/** As quatro seções de Empresa, com o que está salvo num lugar só */
export function CompanySections({ company: initial, logo }: { company: Company; logo: React.ReactNode }) {
  const [company, setCompany] = useState(initial)
  const shared = { company, onSaved: setCompany }
  return (
    <div className="flex max-w-[860px] flex-col gap-5 md:gap-6">
      <CompanySectionForm
        section="identity"
        title="Dados cadastrais"
        description="Aparecem nos relatórios que você exporta."
        before={logo}
        {...shared}
      />
      <CompanySectionForm section="contact" title="Endereço e contato" {...shared} />
      <CompanySectionForm
        section="window"
        title="Janela de a vencer"
        description="Quantos dias antes do vencimento um produto passa a contar como A vencer."
        {...shared}
      />
      <CompanySectionForm section="preferences" title="Preferências" {...shared} />
    </div>
  )
}
