import { ThemeChoice } from "@/components/layout/theme-choice"
import { SettingsSection } from "@/components/layout/settings-section"
import { PasswordSection } from "@/components/settings/password-form"
import { ProfileDataSection } from "@/components/settings/profile-name-form"
import { SettingRow } from "@/components/settings/setting-row"
import { readDemoImages } from "@/lib/services/demo-images"
import { getSession } from "@/lib/services/session"
import { readJournal } from "@/lib/services/demo-store"
import { DemoReset } from "@/components/settings/demo-reset"
import { isLive } from "@/lib/api/config"
import { ROLE_LABEL } from "@/lib/types"

export const metadata = { title: "Meu perfil" }

/**
 * Meu perfil. Desde a issue 086: as linhas têm o rótulo à esquerda (item 40),
 * Seus dados e Senha gravam cada uma com Cancelar e Salvar no cabeçalho (item
 * 41), a foto grava na hora (item 28) e trocar a senha pode tirar os outros
 * aparelhos (item 113).
 */
export default async function PerfilPage() {
  const { user, company } = await getSession()
  // Só no modo de demonstração (issue 071): com a API ligada, quem guarda é o servidor
  // A foto da demonstração (issue 086) também é apagada pelo "Apagar o que a demonstração guardou"
  const demo = isLive("products")
    ? null
    : (await readJournal()).length + Object.values(await readDemoImages()).filter(Boolean).length

  return (
    <div className="flex max-w-[860px] flex-col gap-5 md:gap-6">
      <ProfileDataSection
        name={user.name}
        avatarUrl={user.avatarUrl}
        rows={[
          { label: "Usuário", value: user.login },
          { label: "Empresa", value: company.tradeName },
          { label: "Cargo", value: ROLE_LABEL[user.role] },
        ]}
      />

      <PasswordSection />

      <SettingsSection title="Aparência" description="O tema escuro ajuda em loja com pouca luz.">
        <SettingRow label="Tema" description="Vale para este navegador.">
          <div className="max-w-sm">
            <ThemeChoice />
          </div>
        </SettingRow>
      </SettingsSection>

      {demo !== null ? (
        <SettingsSection
          title="Demonstração"
          description="O Valide ainda não está ligado ao servidor. O que você grava fica guardado só neste navegador, para a demonstração: as ações mais recentes, até umas vinte."
        >
          <p className="mb-4 text-body text-fg">
            {demo === 0
              ? "Nada guardado: as telas mostram o exemplo original."
              : `${demo} ${demo === 1 ? "ação guardada" : "ações guardadas"} neste navegador.`}
          </p>
          <DemoReset count={demo} />
        </SettingsSection>
      ) : null}
    </div>
  )
}
