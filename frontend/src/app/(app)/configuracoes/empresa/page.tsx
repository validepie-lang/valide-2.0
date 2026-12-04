import { NoPermission } from "@/components/ui/no-permission"
import { CompanySections } from "@/components/settings/company-section-form"
import { ImageField } from "@/components/settings/image-field"
import { SettingRow } from "@/components/settings/setting-row"
import { getSession } from "@/lib/services/session"
import { demoRole } from "@/lib/utils/permissions"

export const metadata = { title: "Empresa" }

/**
 * Empresa (SPEC 5.6; issue 086). Desde a 086, cada seção grava sozinha, com
 * Cancelar e Salvar no cabeçalho, e as linhas têm o rótulo à esquerda (itens
 * 41 e 40). O logotipo (item 28) grava na hora, no alto de Dados cadastrais.
 */
export default async function EmpresaPage({ searchParams }: { searchParams: Promise<{ cargo?: string }> }) {
  const [{ user, company }, { cargo }] = await Promise.all([getSession(), searchParams])

  // A interface esconde. O servidor bloqueia de qualquer forma.
  if (demoRole(cargo, user.role) !== "admin") return <NoPermission what="Editar os dados da empresa" />

  return (
    <CompanySections
      company={company}
      logo={
        <SettingRow label="Logotipo" description="Aparece no Início e na folha de retirada impressa.">
          <ImageField kind="logo" name={company.tradeName} url={company.logoUrl} />
        </SettingRow>
      }
    />
  )
}
