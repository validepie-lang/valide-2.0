import type { LucideIcon } from "lucide-react"
import { Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SavedNote, SubmitLabel } from "@/components/ui/form-status"

/**
 * Cancelar e Salvar de uma seção (issue 086, item 41), no cabeçalho dela,
 * como no My Account Page (Behance). Só aparecem quando a seção mudou: com
 * quatro seções na tela, quatro botões cheios parados disputariam a ação
 * principal (design-system.md 14). Salvou, fica a confirmação no lugar.
 *
 * Os botões apontam para o formulário pelo `form`: a seção tem também o que
 * grava na hora (foto, logotipo), fora do formulário.
 */
export function SectionActions({
  formId,
  dirty,
  saving,
  saved,
  onCancel,
  saveLabel = "Salvar",
  icon = Save,
}: {
  formId: string
  dirty: boolean
  saving: boolean
  saved: string | null
  onCancel: () => void
  saveLabel?: string
  icon?: LucideIcon
}) {
  if (!dirty && !saving) return <SavedNote message={saved} />
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <span className="text-label text-fg-muted">Alterações não salvas</span>
      <div className="flex w-full gap-2 sm:w-auto">
        <Button
          variant="ghost"
          size="sm"
          className="flex-1 sm:flex-none"
          onClick={onCancel}
          disabled={saving}
        >
          Cancelar
        </Button>
        <Button type="submit" form={formId} size="sm" className="flex-1 sm:flex-none" aria-busy={saving}>
          <SubmitLabel saving={saving} icon={icon}>
            {saveLabel}
          </SubmitLabel>
        </Button>
      </div>
    </div>
  )
}
