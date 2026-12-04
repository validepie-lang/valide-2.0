"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { markSaved } from "@/components/ui/unsaved-guard"

/** O que a seção tem preenchido, para comparar com o que estava salvo */
function snapshot(form: HTMLFormElement): string {
  const entries = [...new FormData(form).entries()].filter(([, value]) => typeof value === "string")
  return JSON.stringify(entries)
}

/** O que está nos campos passa a ser o valor salvo, para o `form.reset()` voltar a ele */
function keepAsSaved(form: HTMLFormElement) {
  for (const element of form.elements) {
    if (element instanceof HTMLInputElement) {
      if (element.type === "checkbox" || element.type === "radio") element.defaultChecked = element.checked
      else if (element.type !== "file") element.defaultValue = element.value
    } else if (element instanceof HTMLTextAreaElement) {
      element.defaultValue = element.value
    } else if (element instanceof HTMLSelectElement) {
      for (const option of element.options) option.defaultSelected = option.selected
    }
  }
}

/**
 * Se uma seção de campos sem estado mudou (issue 086, item 41). Compara o que
 * está nos campos com o que estava salvo, e não só "alguém digitou": apagar o
 * que digitou esconde de novo Cancelar e Salvar.
 *
 * - `cancel` volta cada campo ao valor salvo (`form.reset()`)
 * - `commit`, depois de gravar, faz do que está nos campos o novo valor salvo,
 *   para o Cancelar seguinte voltar a ele, e não ao de quando a tela abriu
 */
export function useSectionForm() {
  const ref = useRef<HTMLFormElement>(null)
  const saved = useRef("")
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (ref.current) saved.current = snapshot(ref.current)
  }, [])

  const check = useCallback(() => {
    if (ref.current) setDirty(snapshot(ref.current) !== saved.current)
  }, [])

  const cancel = useCallback(() => {
    const form = ref.current
    if (!form) return
    form.reset()
    setDirty(false)
    markSaved(form)
  }, [])

  const commit = useCallback(() => {
    const form = ref.current
    if (!form) return
    keepAsSaved(form)
    saved.current = snapshot(form)
    setDirty(false)
    markSaved(form)
  }, [])

  return { ref, dirty, check, cancel, commit }
}
