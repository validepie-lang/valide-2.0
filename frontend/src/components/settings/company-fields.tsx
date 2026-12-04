import { RowValue, SettingRow } from "@/components/settings/setting-row"
import { CepInput } from "@/components/ui/cep-input"
import { Input, Select } from "@/components/ui/field"
import type { CompanyDraft, CompanyDraftErrors } from "@/lib/utils/settings-draft"
import type { Company } from "@/lib/types"

/** O id de cada campo, na ordem da tela: o primeiro errado recebe o foco */
export const COMPANY_FIELD_IDS: Record<keyof CompanyDraft, string> = {
  cnpj: "emp-cnpj",
  tradeName: "emp-fantasia",
  legalName: "emp-razao",
  stateRegistration: "emp-ie",
  cityRegistration: "emp-im",
  taxRegime: "emp-regime",
  zipCode: "emp-cep",
  street: "emp-rua",
  number: "emp-num",
  district: "emp-bairro",
  city: "emp-cidade",
  phone: "emp-tel",
  secondaryPhone: "emp-tel2",
  email: "emp-email",
  website: "emp-site",
  soonThresholdDays: "janela",
  timezone: "fuso",
}

export type CompanySection = "identity" | "contact" | "window" | "preferences"

/** Os campos de cada seção: cada uma grava sozinha (issue 086, item 41) */
export const SECTION_KEYS: Record<CompanySection, (keyof CompanyDraft)[]> = {
  identity: ["cnpj", "tradeName", "legalName", "stateRegistration", "cityRegistration", "taxRegime"],
  contact: ["zipCode", "street", "number", "district", "city", "phone", "secondaryPhone", "email", "website"],
  window: ["soonThresholdDays"],
  preferences: ["timezone"],
}

/** Lê os campos da seção pelo `name`, que é a chave do rascunho */
export function readSectionDraft(form: HTMLFormElement, keys: (keyof CompanyDraft)[]): Partial<CompanyDraft> {
  const data = new FormData(form)
  return Object.fromEntries(keys.map((key) => [key, String(data.get(key) ?? "")]))
}

type Props = { company: Company; errors: CompanyDraftErrors; readOnly: boolean }

/** Em linhas (issue 086, item 40); sem estado, lidos pelo `name`; a largura segue a resposta */
function helpers({ errors, readOnly }: Props) {
  const input = (key: keyof CompanyDraft, defaultValue: string) => ({
    id: COMPANY_FIELD_IDS[key],
    name: key,
    defaultValue,
    invalid: Boolean(errors[key]),
    "aria-describedby": errors[key] ? `${COMPANY_FIELD_IDS[key]}-mensagem` : undefined,
    readOnly,
  })
  const select = (key: keyof CompanyDraft, defaultValue: string) => ({
    id: COMPANY_FIELD_IDS[key],
    name: key,
    defaultValue,
  })
  const row = (key: keyof CompanyDraft) => ({ htmlFor: COMPANY_FIELD_IDS[key], error: errors[key] })
  return { input, select, row }
}

export function IdentityFields(props: Props) {
  const { company } = props
  const { input, select, row } = helpers(props)
  return (
    <>
      <SettingRow label="CNPJ" {...row("cnpj")} required>
        <Input {...input("cnpj", company.cnpj)} inputMode="numeric" className="sm:max-w-xs" />
      </SettingRow>
      <SettingRow label="Nome fantasia" description="O que está na fachada." {...row("tradeName")} required>
        <Input {...input("tradeName", company.tradeName)} />
      </SettingRow>
      <SettingRow label="Razão social" description="Como está no CNPJ." {...row("legalName")} required>
        <Input {...input("legalName", company.legalName)} />
      </SettingRow>
      <SettingRow label="Inscrição estadual" {...row("stateRegistration")} hint="Opcional">
        <Input {...input("stateRegistration", company.stateRegistration ?? "")} className="sm:max-w-xs" />
      </SettingRow>
      <SettingRow label="Inscrição municipal" {...row("cityRegistration")} hint="Opcional">
        <Input {...input("cityRegistration", company.cityRegistration ?? "")} className="sm:max-w-xs" />
      </SettingRow>
      <SettingRow label="Regime tributário" {...row("taxRegime")}>
        <div className="sm:max-w-xs">
          <Select {...select("taxRegime", company.taxRegime)}>
            <option>Simples Nacional</option>
            <option>Lucro Presumido</option>
            <option>Lucro Real</option>
            <option>MEI</option>
          </Select>
        </div>
      </SettingRow>
    </>
  )
}

export function ContactFields(props: Props) {
  const { company } = props
  const { input, row } = helpers(props)
  return (
    <>
      {/* O CEP preenche logradouro, bairro e cidade (issue 063) */}
      <SettingRow label="CEP" description="Preenche o endereço." {...row("zipCode")}>
        <CepInput
          {...input("zipCode", company.address.zipCode)}
          className="sm:max-w-48"
          targets={{
            street: COMPANY_FIELD_IDS.street,
            district: COMPANY_FIELD_IDS.district,
            city: COMPANY_FIELD_IDS.city,
          }}
        />
      </SettingRow>
      <SettingRow label="Logradouro" {...row("street")}>
        <Input {...input("street", company.address.street)} />
      </SettingRow>
      <SettingRow label="Número" {...row("number")}>
        <Input {...input("number", company.address.number)} className="sm:max-w-32" />
      </SettingRow>
      <SettingRow label="Bairro" {...row("district")}>
        <Input {...input("district", company.address.district)} className="sm:max-w-sm" />
      </SettingRow>
      <SettingRow label="Cidade" {...row("city")}>
        <Input {...input("city", company.address.city)} className="sm:max-w-sm" />
      </SettingRow>
      <SettingRow label="Telefone" {...row("phone")}>
        <Input {...input("phone", company.phone)} type="tel" className="sm:max-w-xs" />
      </SettingRow>
      <SettingRow
        label="Segundo telefone"
        description="Ex.: o WhatsApp da loja."
        {...row("secondaryPhone")}
        hint="Opcional"
      >
        <Input
          {...input("secondaryPhone", company.secondaryPhone ?? "")}
          type="tel"
          className="sm:max-w-xs"
        />
      </SettingRow>
      <SettingRow label="E-mail" {...row("email")}>
        <Input {...input("email", company.email)} type="email" />
      </SettingRow>
      <SettingRow label="Site" {...row("website")} hint="Opcional">
        <Input
          {...input("website", company.website ?? "")}
          type="url"
          inputMode="url"
          placeholder="Ex.: www.suafarmacia.com.br"
        />
      </SettingRow>
    </>
  )
}

/* Decisão fechada em 16/09: 30 dias como padrão, configurável por conta */
export function WindowFields(props: Props) {
  const { select, row } = helpers(props)
  return (
    <SettingRow
      label="Avisar com antecedência de"
      {...row("soonThresholdDays")}
      hint="Padrão de 30 dias. Loja com giro rápido costuma usar menos. Ao salvar, a contagem do painel inteiro muda."
    >
      <div className="sm:max-w-xs">
        <Select {...select("soonThresholdDays", String(props.company.soonThresholdDays))}>
          <option value="7">7 dias</option>
          <option value="15">15 dias</option>
          <option value="30">30 dias</option>
          <option value="45">45 dias</option>
          <option value="60">60 dias</option>
          <option value="90">90 dias</option>
        </Select>
      </div>
    </SettingRow>
  )
}

export function PreferenceFields(props: Props) {
  const { select, row } = helpers(props)
  return (
    <>
      <SettingRow label="Fuso horário" {...row("timezone")}>
        <div className="sm:max-w-sm">
          <Select {...select("timezone", props.company.timezone)}>
            <option value="America/Bahia">Brasília, horário de Salvador</option>
            <option value="America/Sao_Paulo">Brasília, horário de São Paulo</option>
            <option value="America/Manaus">Manaus</option>
          </Select>
        </div>
      </SettingRow>
      {/* Uma opção só: lista de escolha com um item é ruído */}
      <SettingRow label="Moeda">
        <RowValue>Real brasileiro, R$</RowValue>
      </SettingRow>
    </>
  )
}
